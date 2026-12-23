from playwright.sync_api import sync_playwright, expect
import os
user=dict(id=1,firstName="CI",lastName="Admin",email="ci@example.test",phone="000",username="ci-admin",roleId=111,roleCode="ADMIN",roleLabel="Admin",permissions=dict(read=True,write=True,update=True,delete=True))
logged_in=False
catalog=[dict(code="TEST-A",description="Test A",color="#2F855A",wasteGroup="Gruppo A"),dict(code="TEST-B",description="Test B",color="#D49A2B",wasteGroup="Gruppo B")]
rules=[]
bags=[dict(id=1,code="SAC-001",description="Test A",eerCode="TEST-A",color="#2F855A",positionX=0,positionY=0,positionZ=1),dict(id=2,code="SAC-002",description="Test B",eerCode="TEST-B",color="#D49A2B",positionX=0,positionY=0,positionZ=2)]
requests=[]
map_data=dict(id=1,name="Area di prova",location="Magazzino test",customer="Cliente test",responsible="Responsabile test",status="ACTIVE",practiceId=None)
def state(): return dict(grid=dict(cols=10,rows=6),createdAt="2026-12-23T12:00:00Z",images=[],snapshots=[],bags=bags,catalog=catalog,rulesCount=len([r for r in rules if r["active"]]),violations=[],revision="fake-revision",status="ACTIVE")
def handler(route):
    req=route.request; path=req.url.split("/api/")[1]; method=req.method
    requests.append((method,path))
    global logged_in
    if method not in ("GET","HEAD"):
        assert req.headers.get("x-travelwaste-request")=="1"
    if path=="auth/me":
        if not logged_in: return route.fulfill(status=401,json={"message":"Accedi"})
        data=user
    elif path=="auth/login":
        assert req.post_data_json["username"]=="ci-admin"
        logged_in=True
        data=user
    elif path=="maps/1":
        if method=="PATCH":
            assert req.post_data_json["name"]=="Area aggiornata"
            map_data.update(req.post_data_json)
            data={"ok":True}
        else: data=map_data
    elif path=="maps/1/storage":
        if method=="POST":
            body=req.post_data_json
            if body["action"]=="add":
                assert body["positionZ"]==3
                if body["code"]=="BLOCCATO":
                    return route.fulfill(status=409,json={"message":"Posizionamento non consentito","violations":[{"key":"r:test","ruleId":1,"ruleName":"Regola test","severity":"block","bagIds":[2],"message":"Condizione di prova"}]})
                bags.append(dict(id=3,code=body["code"],description=body["description"],eerCode=body["eerCode"],color="#2F855A",positionX=body["positionX"],positionY=body["positionY"],positionZ=body["positionZ"]))
        data=state()
    else:
        if path=="storage/config": data=dict(catalog=catalog,rules=rules)
        elif path=="storage/rules" and method=="POST":
            body=req.post_data_json
            assert body["sourceValue"]=="TEST-A" and body["targetValue"]=="TEST-B" and body["kind"]=="group" and body["severity"]=="block" and body["active"]
            rules.append(dict(body,id=1,version=1))
            data=dict(catalog=catalog,rules=rules)
        elif path=="storage/rules/1" and method=="PUT":
            body=req.post_data_json; assert body["version"]==1 and body["kind"]=="same_cell"
            rules[0]=dict(body,id=1,version=2)
            data=dict(catalog=catalog,rules=rules)
        elif path=="storage/rules/1/history": data=[dict(version=2,snapshot=rules[0],changedBy="Test",changedAt="2026-12-23T12:00:00Z")]
        elif path=="storage/audit": data=[]
        else: return route.fulfill(status=404,json={"message":"Unknown test route"})
    route.fulfill(status=200,json=data)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),headless=True,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":1440,"height":1000})
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.route("**/api/**",handler)
    page.goto("http://127.0.0.1:4173/configuration/storage")
    expect(page.get_by_role("heading",name="Accedi a TravelWaste")).to_be_visible()
    page.get_by_label("Username").fill("ci-admin")
    page.get_by_label("Password").fill("ci-test-password-2026")
    page.get_by_role("button",name="Login",exact=True).click()
    expect(page.get_by_role("heading",name="Ciao, CI!")).to_be_visible()
    page.goto("http://127.0.0.1:4173/configuration/storage")
    expect(page.get_by_role("heading",name="Regole di stoccaggio")).to_be_visible()
    page.get_by_role("button",name="+ Nuova regola").click()
    page.get_by_label("Nome *").fill("Regola test")
    page.get_by_label("Seleziona origine").select_option("TEST-A")
    page.get_by_label("Seleziona destinazione").select_option("TEST-B")
    page.get_by_label("Tipo di regola").select_option("group")
    page.get_by_label("Regola attiva").check()
    if os.environ.get("UI_SCREENSHOTS"): page.screenshot(path="/tmp/ecotrack-rule-form.png",full_page=True)
    page.get_by_role("button",name="Salva regola").click()
    expect(page.get_by_text("Regola salvata.",exact=False)).to_be_visible()
    expect(page.get_by_text("Regola test",exact=True)).to_be_visible()
    page.get_by_role("button",name="Modifica",exact=True).click()
    page.get_by_label("Tipo di regola").select_option("same_cell")
    page.get_by_role("button",name="Salva regola").click()
    expect(page.get_by_text("Versione 2",exact=True)).to_be_visible()
    page.get_by_role("button",name="Storico",exact=True).click()
    expect(page.get_by_role("heading",name="Storico · Regola test")).to_be_visible()
    page.evaluate("window.history.pushState({}, '', '/maps/1'); window.dispatchEvent(new PopStateEvent('popstate'))")
    expect(page.get_by_role("heading",name="Area di prova")).to_be_visible()
    expect(page.get_by_role("button",name="A1, SAC-002, 2 sacchi")).to_be_visible()
    page.get_by_label("Strato",exact=True).select_option("1")
    expect(page.get_by_role("button",name="A1, SAC-001, 2 sacchi")).to_be_visible()
    page.get_by_role("button",name="A1, SAC-001, 2 sacchi").click()
    expect(page.get_by_text("Strato 2 · SAC-002",exact=True)).to_be_visible()
    expect(page.get_by_text("Strato 1 · SAC-001",exact=True)).to_be_visible()
    page.get_by_role("button",name="Modifica",exact=True).click()
    page.get_by_role("button",name="+ Aggiungi al livello 3").click()
    page.get_by_label("Codice sacco *").fill("BLOCCATO")
    page.get_by_label("Codice rifiuto *").select_option("TEST-A")
    page.get_by_role("button",name="Salva posizione").click()
    expect(page.get_by_text("Posizionamento non consentito",exact=False)).to_be_visible()
    expect(page.get_by_text("Condizione di prova",exact=False)).to_be_visible()
    page.get_by_label("Codice sacco *").fill("SAC-003")
    page.get_by_role("button",name="Salva posizione").click()
    expect(page.get_by_text("Modifica salvata.")).to_be_visible()
    expect(page.get_by_role("button",name="A1, SAC-003, 3 sacchi")).to_be_visible()
    page.get_by_role("button",name="Modifica dati",exact=True).click()
    page.get_by_label("Nome *",exact=True).fill("Area aggiornata")
    page.get_by_role("button",name="Salva dati",exact=True).click()
    expect(page.get_by_role("heading",name="Area aggiornata")).to_be_visible()
    if os.environ.get("UI_SCREENSHOTS"): page.screenshot(path="/tmp/ecotrack-map.png",full_page=True)
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),"Mobile page overflow"
    if os.environ.get("UI_SCREENSHOTS"): page.screenshot(path="/tmp/ecotrack-map-mobile.png",full_page=True)
    user.update(roleId=113,roleCode="OPERATOR",roleLabel="Operatore",permissions=dict(read=True,write=False,update=False,delete=False))
    page.goto("http://127.0.0.1:4173/configuration/storage")
    expect(page.get_by_role("heading",name="Accesso non autorizzato")).to_be_visible()
    page.goto("http://127.0.0.1:4173/maps/1")
    expect(page.get_by_role("heading",name="Area aggiornata")).to_be_visible()
    expect(page.get_by_role("button",name="Modifica",exact=True)).to_have_count(0)
    assert not errors,errors
    print("UI smoke OK: administrator access, create/edit/history rules, layer navigation, stacking, blocked placement, successful placement, responsive render.")
    browser.close()
