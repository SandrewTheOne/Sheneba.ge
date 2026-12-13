"""Verify the real Supabase Auth flow against an isolated local stack and Mailpit."""

import json
import os
import time
import uuid
from html.parser import HTMLParser
from urllib.parse import urlsplit
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright


app = os.environ.get("SHENEBA_AUTH_TEST_URL", "http://localhost:3000")
mailpit = os.environ.get("SHENEBA_MAILPIT_URL", "http://127.0.0.1:54324")
if any(urlsplit(url).hostname not in {"127.0.0.1", "localhost", "::1"} for url in (app, mailpit)):
    raise ValueError("Run this test against a local app and mail inbox.")


class EmailLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.links.extend(value for key, value in attrs if key == "href")


def get_json(url):
    with urlopen(url, timeout=3) as response:
        return json.load(response)


def wait_for_link(email, kind):
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        for summary in get_json(f"{mailpit}/api/v1/messages")["messages"]:
            if not any(to["Address"] == email for to in summary["To"]):
                continue
            message = get_json(f"{mailpit}/api/v1/message/{summary['ID']}")
            parser = EmailLinks()
            parser.feed(message["HTML"])
            for link in parser.links:
                if link.startswith(f"{app}/auth/callback?") and f"type={kind}" in link:
                    return link
        time.sleep(0.3)
    raise AssertionError(f"No {kind} email reached the test inbox")


def login(page, email, password):
    page.get_by_role("button", name="Log in", exact=True).click()
    dialog = page.get_by_role("dialog")
    dialog.get_by_label("Email", exact=True).fill(email)
    dialog.get_by_label("Password", exact=True).fill(password)
    dialog.get_by_role("button", name="Log in", exact=True).click()
    return dialog


def logout(page):
    page.get_by_role("button", name="My account", exact=True).click()
    page.get_by_role("dialog").get_by_role("button", name="Log out", exact=True).click()
    expect(page.get_by_role("banner").get_by_role("button", name="Log in", exact=True)).to_be_visible()


email = f"qa-{uuid.uuid4().hex}@example.test"
password = "Initial-qa-password-51!"
new_password = "Updated-qa-password-62!"

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    signup = browser.new_context(viewport={"width": 1440, "height": 900})
    signup.add_init_script("localStorage.setItem('sheneba-locale', 'en')")
    page = signup.new_page()
    page.goto(app, wait_until="networkidle")
    assert page.request.get(f"{app}/auth/session").json() == {"account": None, "available": True}
    page.get_by_role("banner").get_by_role("button", name="Register", exact=True).click()
    form = page.get_by_role("dialog")
    form.get_by_label("Your name").fill("Sheneba QA")
    form.get_by_label("Password", exact=True).fill(password)
    form.get_by_label("Confirm password", exact=True).fill(new_password)
    form.get_by_label("Email", exact=True).fill("someone@gmail")
    form.get_by_role("button", name="Register", exact=True).click()
    expect(form.get_by_role("alert")).to_have_text("Enter a complete email address, such as name@gmail.com.")
    form.get_by_label("Email", exact=True).fill(email)
    form.get_by_role("button", name="Register", exact=True).click()
    expect(form.get_by_role("alert")).to_have_text("The passwords do not match.")
    form.get_by_label("Confirm password", exact=True).fill(password)
    form.get_by_role("button", name="Register", exact=True).click()
    expect(form.get_by_role("heading", name="Check your email")).to_be_visible()
    page.keyboard.press("Escape")

    form = login(page, email, password)
    expect(form.get_by_role("alert")).to_have_text("Confirm your email before logging in.")
    page.keyboard.press("Escape")

    confirmation = wait_for_link(email, "email")
    other = browser.new_context(viewport={"width": 1440, "height": 900})
    other.add_init_script("localStorage.setItem('sheneba-locale', 'en')")
    verified = other.new_page()
    verified.goto(confirmation, wait_until="networkidle")
    expect(verified.get_by_role("heading", name="Your email is verified")).to_be_visible()
    session = verified.request.get(f"{app}/auth/session")
    assert session.json()["account"] == {"email": email, "name": "Sheneba QA"}
    assert "no-store" in session.headers["cache-control"]
    auth_cookies = [cookie for cookie in other.cookies() if "-auth-token" in cookie["name"]]
    assert auth_cookies and all(cookie["httpOnly"] for cookie in auth_cookies)
    verified.reload(wait_until="networkidle")
    logout(verified)
    assert verified.request.get(f"{app}/auth/session").json()["account"] is None
    verified.goto(confirmation, wait_until="networkidle")
    expect(verified.get_by_role("heading", name="This link is invalid or has expired")).to_be_visible()

    expect(login(page, "someone@gmail", password).get_by_role("alert")).to_have_text("Enter a complete email address, such as name@gmail.com.")
    page.keyboard.press("Escape")
    expect(login(page, email, "wrong-password").get_by_role("alert")).to_have_text("The email or password is incorrect.")
    page.keyboard.press("Escape")
    login(page, email, password)
    expect(page.get_by_role("banner").get_by_role("button", name="My account")).to_be_visible()
    logout(page)

    page.get_by_role("banner").get_by_role("button", name="Log in", exact=True).click()
    page.get_by_role("button", name="Forgot password?").click()
    form = page.get_by_role("dialog")
    form.get_by_label("Email", exact=True).fill(email)
    form.get_by_role("button", name="Send email").click()
    expect(form.get_by_role("heading", name="Check your email")).to_be_visible()

    verified.goto(wait_for_link(email, "recovery"), wait_until="networkidle")
    expect(verified.get_by_role("heading", name="Reset password")).to_be_visible()
    verified.get_by_label("Password", exact=True).fill(new_password)
    verified.get_by_label("Confirm password", exact=True).fill(new_password)
    verified.get_by_role("button", name="Reset password", exact=True).click()
    expect(verified.get_by_role("heading", name="Your password has been updated")).to_be_visible()
    logout(verified)

    expect(login(verified, email, password).get_by_role("alert")).to_have_text("The email or password is incorrect.")
    verified.keyboard.press("Escape")
    login(verified, email, new_password)
    expect(verified.get_by_role("banner").get_by_role("button", name="My account")).to_be_visible()
    browser.close()

print("PASS: registration, password validation, cross-browser email verification, persistent cookies, login, logout, invalid link, and password reset")
