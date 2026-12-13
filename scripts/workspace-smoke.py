"""Exercise the member workspace against an isolated local Supabase project."""

import base64
import json
import os
import uuid
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright


app = os.environ.get("SHENEBA_AUTH_TEST_URL", "http://localhost:3000")
supabase = os.environ.get("SHENEBA_TEST_SUPABASE_URL", "http://127.0.0.1:54321")
service_key = os.environ["SHENEBA_TEST_SERVICE_KEY"]
if any(urlsplit(url).hostname not in {"127.0.0.1", "localhost", "::1"} for url in (app, supabase)):
    raise ValueError("Run this test against a local app and Supabase instance.")

password = "Workspace-QA-password-123!"


def create_member(name):
    email = f"workspace-{uuid.uuid4().hex}@example.test"
    body = json.dumps({"email": email, "password": password, "email_confirm": True, "user_metadata": {"full_name": name}}).encode()
    request = Request(f"{supabase}/auth/v1/admin/users", data=body, headers={
        "Content-Type": "application/json", "apikey": service_key, "Authorization": f"Bearer {service_key}",
    })
    with urlopen(request, timeout=10) as response:
        return email, json.load(response)["id"]


def new_page(browser):
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    context.add_init_script("localStorage.setItem('sheneba-locale', 'en')")
    return context.new_page()


def sign_in(dialog, email):
    dialog.get_by_label("Email", exact=True).fill(email)
    dialog.get_by_label("Password", exact=True).fill(password)
    dialog.get_by_role("button", name="Log in", exact=True).click()


owner_email, owner_id = create_member("Workspace owner")
other_email, _ = create_member("Other member")
png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=")

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    owner, other, guest = (new_page(browser) for _ in range(3))
    assert guest.request.get(f"{app}/api/account").status == 401

    owner.goto(app, wait_until="networkidle")
    owner.get_by_role("button", name="Post a project", exact=True).first.click()
    dialog = owner.get_by_role("dialog")
    dialog.get_by_role("button", name="Log in", exact=True).click()
    sign_in(dialog, owner_email)
    dialog.get_by_label("Project title").fill("Riverside studio")
    dialog.get_by_label("Description", exact=True).fill("A private project draft with a real cover image.")
    dialog.get_by_label("Cover image").set_input_files({"name": "cover.png", "mimeType": "image/png", "buffer": png})
    dialog.get_by_role("button", name="Save project").click()
    expect(dialog.get_by_text("Saved to your account")).to_be_visible()
    dialog.get_by_role("link", name="My account").click()
    owner.wait_for_url("**/account")

    data = owner.request.get(f"{app}/api/account").json()
    project = next(item for item in data["entries"] if item["title"] == "Riverside studio")
    assert project["is_published"] is False and project["imageUrl"]
    assert owner.request.get(project["imageUrl"]).status == 200
    project_url = f"{app}/projects/{project['id']}"
    assert guest.request.get(project_url).status == 404
    assert guest.request.get(f"{app}/members/{owner_id}").status == 404

    owner.get_by_label("Display name").fill("Riverside Studio")
    owner.get_by_label("Headline").fill("Architecture and adaptive reuse")
    owner.get_by_label("About", exact=True).fill("A studio portfolio.")
    owner.get_by_role("checkbox", name="Make my profile public").check()
    owner.get_by_role("button", name="Save profile").click()
    expect(owner.get_by_role("link", name="View public profile")).to_be_visible()

    card = owner.locator(".workspace-work-card").filter(has_text="Riverside studio")
    card.get_by_role("button", name="Publish", exact=True).click()
    expect(card.get_by_role("link", name="View publication")).to_be_visible()
    guest.goto(f"{app}/projects", wait_until="networkidle")
    guest.locator(f'a[href="/projects/{project["id"]}"]').click()
    expect(guest.get_by_role("heading", name="Riverside studio", exact=True)).to_be_visible()
    expect(guest.get_by_role("link", name="Riverside Studio", exact=True)).to_be_visible()
    assert guest.get_by_role("img", name="Riverside studio").evaluate("image => image.complete && image.naturalWidth > 0")

    card.get_by_text("Edit title and description").click()
    card.get_by_label("Project title").fill("Riverside design studio")
    card.get_by_role("button", name="Save changes").click()
    expect(owner.get_by_role("heading", name="Riverside design studio", exact=True)).to_be_visible()

    owner.get_by_role("button", name="My posts", exact=True).click()
    owner.get_by_role("button", name="New post", exact=True).click()
    dialog.get_by_label("Post title").fill("Studio update")
    dialog.get_by_label("Description", exact=True).fill("We finished the first drawings.")
    dialog.get_by_label("Visibility").select_option("public")
    dialog.get_by_role("button", name="Save post").click()
    expect(dialog.get_by_text("Published", exact=True)).to_be_visible()
    owner.keyboard.press("Escape")
    expect(owner.get_by_role("heading", name="Studio update")).to_be_visible()

    owner.get_by_role("button", name="Collaborations", exact=True).click()
    owner.get_by_text("Add a collaboration", exact=True).click()
    owner.get_by_label("Person or company").fill("Example Engineering")
    owner.get_by_label("Role", exact=True).fill("Structural design")
    owner.get_by_label("Related project").select_option(project["id"])
    owner.get_by_label("Date", exact=True).fill("2026-10-01")
    owner.get_by_role("button", name="Save collaboration").click()
    expect(owner.get_by_role("heading", name="Example Engineering")).to_be_visible()
    owner.reload(wait_until="networkidle")
    owner.get_by_role("button", name="Collaborations", exact=True).click()
    expect(owner.get_by_role("heading", name="Example Engineering")).to_be_visible()

    guest.goto(f"{app}/members/{owner_id}", wait_until="networkidle")
    expect(guest.get_by_role("heading", name="Riverside Studio", exact=True)).to_be_visible()
    expect(guest.get_by_role("link", name="Studio update", exact=False)).to_be_visible()
    expect(guest.get_by_text("Example Engineering")).to_have_count(0)

    other.goto(app, wait_until="networkidle")
    other.get_by_role("banner").get_by_role("button", name="Log in", exact=True).click()
    sign_in(other.get_by_role("dialog"), other_email)
    expect(other.get_by_role("banner").get_by_role("link", name="My account")).to_be_visible()
    assert other.request.get(f"{app}/api/account").json()["entries"] == []
    assert other.request.get(f"{app}/api/account?tab=collaborations").json()["collaborations"] == []

    retry = {"id": str(uuid.uuid4()), "kind": "post", "title": "Retried draft",
             "description": "Two uploads with one submission ID.", "image": {
                 "name": "retry.png", "mimeType": "image/png", "buffer": png}}
    assert owner.request.post(f"{app}/api/work", multipart=retry).status == 201
    assert owner.request.post(f"{app}/api/work", multipart=retry).json()["id"] == retry["id"]
    assert guest.request.get(f"{app}/projects/{retry['id']}").status == 404

    owner.get_by_role("button", name="My projects", exact=True).click()
    owner.get_by_role("button", name="Make private", exact=True).click()
    expect(owner.get_by_text("Private draft", exact=True)).to_be_visible()
    assert guest.request.get(project_url).status == 404
    owner.set_viewport_size({"width": 320, "height": 850})
    assert owner.evaluate("document.documentElement.scrollWidth <= innerWidth")
    browser.close()

print("PASS: account profile, project image upload, drafts, published gallery, post, private collaboration history, access isolation, and mobile layout")
