"""Tester /conflits-2 et vérifier /conflits dans Chromium (Playwright Python).

Démarrer Next.js puis lancer ce script. DATLAS_URL désigne le serveur
(par défaut localhost:3000), DATLAS_CHROMIUM un binaire Chromium facultatif.
"""
import os
import re
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright


BASE = os.environ.get("DATLAS_URL", "http://localhost:3000").rstrip("/")
PARCOURS = BASE + "/conflits-2"
ORIGINAL = BASE + "/conflits"
ORIGINE = urlsplit(PARCOURS).netloc


def ouvrir(page, suffixe="", adresse=PARCOURS):
    def requete(route):
        url = urlsplit(route.request.url)
        if url.scheme in ("http", "https") and url.netloc != ORIGINE:
            route.abort()
        else:
            route.continue_()
    page.route("**/*", requete)
    reponse = page.goto(adresse + suffixe, wait_until="domcontentloaded", timeout=120000)
    assert reponse and reponse.ok, "La page publique des conflits n'a pas répondu"
    expect(page.get_by_role("heading", level=1)).to_contain_text("Conflits", timeout=60000)
    for section in ("globe", "chiffres-cles", "sources"):
        expect(page.locator("#" + section)).to_have_count(1)
    expect(page.locator("#globe canvas").first).to_be_visible(timeout=60000)


def jalon(page, titre):
    expect(page.get_by_text(titre, exact=True).first).to_be_visible(timeout=20000)


def navigateur(p, largeur, tactile=False):
    browser = p.chromium.launch(
        executable_path=os.environ.get("DATLAS_CHROMIUM"),
        args=["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--use-gl=angle"],
    )
    page = browser.new_page(
        viewport={"width": largeur, "height": 844 if tactile else 1000},
        is_mobile=tactile, has_touch=tactile, reduced_motion="reduce",
    )
    erreurs = []
    page.on("pageerror", lambda erreur: erreurs.append(str(erreur)))
    return browser, page, erreurs


with sync_playwright() as p:
    browser, page, erreurs = navigateur(p, 1360)
    ouvrir(page)
    globe = page.locator("#globe")
    recherche = globe.get_by_role("searchbox")
    categorie = globe.get_by_role("tablist", name="Catégorie")
    expect(recherche).to_be_visible()
    expect(categorie).to_be_visible()

    globe.get_by_role("button", name="Ukraine", exact=True).click()
    jalon(page, "Le statut de la Crimée est contesté")
    globe.get_by_role("button", name="Étape suivante", exact=True).click()
    jalon(page, "Des civils fuient vers les pays voisins")
    globe.get_by_role("button", name="Revenir à l’inventaire", exact=True).click()
    expect(recherche).to_be_visible()

    globe.get_by_role("button", name="Soudan", exact=True).click()
    jalon(page, "La guerre éclate au Soudan")
    globe.get_by_role("button", name="Étape suivante", exact=True).click()
    jalon(page, "Des familles trouvent refuge au Tchad")
    expect(page).to_have_url(re.compile(r"/conflits-2\?(?=[^#]*recit=VIZ-C-020)(?=[^#]*etape=tchad)"))
    url = urlsplit(page.url)
    assert url.path == "/conflits-2"
    parametres = parse_qs(url.query)
    assert parametres["recit"] == ["VIZ-C-020"] and parametres["etape"] == ["tchad"]
    page.reload(wait_until="domcontentloaded")
    jalon(page, "Des familles trouvent refuge au Tchad")
    globe.get_by_role("button", name="Revenir à l’inventaire", exact=True).click()
    expect(recherche).to_be_visible()
    page.wait_for_function("!new URLSearchParams(location.search).has('recit')")

    globe.get_by_role("button", name="Colombie", exact=True).click()
    jalon(page, "Un cessez-le-feu est convenu à La Havane")
    globe.get_by_role("button", name="Étape suivante", exact=True).click()
    jalon(page, "L’accord final révisé est signé à Bogotá")
    expect(globe.locator("canvas").first).to_be_visible()
    assert not erreurs, erreurs
    browser.close()

    browser, mobile, erreurs = navigateur(p, 390, tactile=True)
    ouvrir(mobile, "?recit=VIZ-C-020&etape=tchad")
    jalon(mobile, "Des familles trouvent refuge au Tchad")
    mobile.get_by_role("button", name="Voir le récit", exact=True).click()
    expect(mobile.get_by_text("Des familles trouvent refuge au Tchad", exact=True).first).to_be_in_viewport()
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    mobile.get_by_role("button", name="Revenir à l’inventaire", exact=True).click()
    expect(mobile.locator("#globe").get_by_role("searchbox")).to_be_visible()
    assert not erreurs, erreurs
    browser.close()

    browser, ancienne, erreurs = navigateur(p, 1360)
    ouvrir(ancienne, "?conflit=VIZ-C-020", adresse=ORIGINAL)
    inventaire = ancienne.locator("#globe")
    expect(inventaire.get_by_role("searchbox")).to_be_visible()
    expect(inventaire.get_by_role("tablist", name="Catégorie")).to_be_visible()
    expect(inventaire.get_by_role("heading", name=re.compile(r"^Soudan(?:$| :)"))).to_be_visible()
    expect(inventaire.get_by_role("button", name="Étape suivante", exact=True)).to_have_count(0)
    expect(inventaire.get_by_role("button", name="Revenir à l’inventaire", exact=True)).to_have_count(0)
    assert parse_qs(urlsplit(ancienne.url).query).get("conflit") == ["VIZ-C-020"]
    assert not erreurs, erreurs
    browser.close()

print("OK : /conflits-2, récits intégrés, WebGL, mobile et lien direct ; /conflits et sélection d’origine conservés.")
