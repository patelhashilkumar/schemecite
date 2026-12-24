"""A saved page is trimmed to the scheme text before it is stored in the repo."""

from ingest.snapshot import trim

MYSCHEME = """<html><script>key='AIza-secret'</script><h1>Demo Yojana</h1><p>menu</p>
<div id="benefits" class="pt-10"><h3 class="x">Benefits</h3><div style="a"><span>Rs 500</span><svg></svg></div></div>
<div id="application-process" class="pt-10"><h3>Application Process</h3>
<div class="capitalize hover:cursor-pointer border-green-600">Online</div>
<div class="capitalize hover:cursor-pointer">Offline</div><p>Step 1</p></div></html>"""


def test_keeps_sections_and_drops_the_rest_of_the_page():
    page = trim(MYSCHEME)
    assert '<div id="benefits"><h3>Benefits</h3>' in page
    assert "Demo Yojana" in page
    for unwanted in ("AIza", "menu", "svg", "style", "class"):
        assert unwanted not in page


def test_unopened_tab_is_recorded_as_missing_not_shown_as_text():
    # myScheme only loads the open tab. The other tab's steps are not in the page at all.
    page = trim(MYSCHEME)
    assert '<meta content="Offline" name="missing-tab"/>' in page
    assert ">Offline<" not in page
    assert ">Online<" in page


def test_keeps_the_gujarat_department_table():
    page = trim(
        '<nav>x</nav><div class="schemedetails_con"><h3>N</h3><table><tr><td>a</td></tr></table></div>'
    )
    assert "<table><tr><td>a</td></tr></table>" in page
    assert "nav" not in page


def test_half_loaded_page_is_refused():
    import pytest

    with pytest.raises(ValueError, match="no scheme text"):
        trim("<h1>myScheme</h1><p>chat window only</p>")
