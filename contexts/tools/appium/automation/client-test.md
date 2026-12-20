---
security_profile: appium-local-workflows
owner: appium
id: appium.automation.client-test
name: client-test
description: "Build a repeatable client test"
---

# Build a repeatable client test

Check the installed client's options, locator and wait APIs against a
working test or local type definitions. Translate live MCP element
references into stable queries. Never persist session IDs or element
handles. For a new fixture ensure teardown runs on assertion failure and
only quits a session it owns. Restore temporary context changes in cleanup.

When borrowing a warm session, assert the starting screen before the first
mutation. If setup owns navigation, restore the baseline there and verify
it. Otherwise fail with the observed precondition and keep the borrowed
session open. For tab changes, check the destination title and a unique
content marker. A persistent navigation label can be present on both
screens. If teardown also fails, retain the original assertion failure.

Example for a Python pytest project with a driver fixture and verified
Android resource IDs. The fixture opens the search screen with an empty
query and no results, and the test catalog contains one matching item.
Replace these example values with observed application data.

```python
from appium.webdriver.common.appiumby import AppiumBy
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


def test_catalog_search(driver):
    wait = WebDriverWait(driver, 10)
    query = (AppiumBy.ID, "example.shop:id/query")
    submit = (AppiumBy.ID, "example.shop:id/search")
    result = (AppiumBy.ID, "example.shop:id/result_title")
    wait.until(EC.visibility_of_element_located(query)).send_keys("Pear")
    wait.until(EC.element_to_be_clickable(submit)).click()
    wait.until(EC.text_to_be_present_in_element(result, "Pear"))
    assert wait.until(EC.visibility_of_element_located(result)).text == "Pear"
```

For a list, scope the result to the intended row and verify its identity.
If prior results may persist, establish a distinct baseline or wait for a
query-specific change. Avoid fixed sleeps and repeated submissions in wait
callbacks. Keep timeout budgets consistent with the fixture's implicit wait.

Use the repository's wrapper and runner. For example, a pytest project
can select `python -m pytest tests/test_catalog.py::test_catalog_search`.
Check the test count, skips and exit status. On failure record the first
unexpected screen and command with sensitive values removed.
