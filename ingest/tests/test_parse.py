"""Each source format becomes passages with the right section and the source's own words."""


from ingest.parse import LIMIT, parse_myscheme


def as_dict(parts):
    return {part: (section, text) for part, section, text in parts}


def test_myscheme_sections():
    page = """<h1>Demo</h1>
    <div id="details"><h3>Details</h3><div>About <b>it</b>.</div></div>
    <div id="benefits"><h3>Benefits</h3><ol><li>Rs 500</li><li>Rs 900</li></ol></div>
    <div id="application-process"><h3>Application Process</h3><div>Step 1</div></div>
    <div id="documents-required"><h3>Documents Required</h3><div>Aadhaar</div></div>
    <div id="sources"><h3>Sources And References</h3><a>x</a></div>"""
    assert as_dict(parse_myscheme(page)) == {
        "details": ("other", "Details\nAbout it."),
        "benefits": ("benefits", "Benefits\n- Rs 500\n- Rs 900"),
        "application-process": ("apply", "Application Process\nStep 1"),
        "documents-required": ("documents", "Documents Required\nAadhaar"),
    }


def test_every_piece_of_a_long_exclusions_list_keeps_its_heading():
    items = "".join(f"<li>Group {n} {'x' * 200}</li>" for n in range(20))
    page = f'<div id="exclusions"><h3>Exclusions</h3><ol>{items}</ol></div>'
    parts = parse_myscheme(page)
    assert [p[0] for p in parts][:2] == ["exclusions", "exclusions-2"]
    for _, section, text in parts:
        assert section == "eligibility"
        assert text.startswith("Exclusions\n")
        assert len(text) <= LIMIT
    assert sum(text.count("Group") for *_, text in parts) == 20


def test_each_faq_is_its_own_passage():
    page = """<div id="faqs"><h3>FAQ</h3><div><div><p>Who can join? </p></div><div><span>Anyone.</span></div></div>
    <div><div><p>Is it free?</p></div><div><span>No.</span></div></div></div>"""
    assert parse_myscheme(page) == [
        ("faq-1", "other", "Who can join?\nAnyone."),
        ("faq-2", "other", "Is it free?\nNo."),
    ]


def test_table_cells_stay_on_one_line():
    page = '<div id="benefits"><h3>Benefits</h3><table><tr><td>Rs. 50,000/-</td><td>BTech</td></tr></table></div>'
    assert as_dict(parse_myscheme(page))["benefits"][1] == "Benefits\nRs. 50,000/- | BTech"


def test_section_left_blank_by_the_site_is_skipped():
    # Real case: "Documents Required" is empty for PMSBY and PMJJBY.
    assert (
        parse_myscheme(
            '<div id="documents-required"><h3>Documents Required</h3><div> \ufeff<br/></div></div>'
        )
        == []
    )


def test_number_broken_across_tags_is_not_given_extra_spaces():
    page = '<div id="benefits"><h3>Benefits</h3><p>Rs. <span>50</span><span>,</span><span>000</span></p></div>'
    assert parse_myscheme(page) == [("benefits", "benefits", "Benefits\nRs. 50,000")]


def test_one_very_long_paragraph_is_split_at_sentence_ends():
    sentences = [f"Sentence number {n} {'word ' * 20}ends here." for n in range(30)]
    page = f'<div id="details"><h3>Details</h3><p>{" ".join(sentences)}</p></div>'
    parts = parse_myscheme(page)
    assert len(parts) > 1
    assert all(len(text) <= LIMIT and text.startswith("Details\n") for *_, text in parts)
    joined = " ".join(text.removeprefix("Details\n").replace("\n", " ") for *_, text in parts)
    assert joined.split() == " ".join(sentences).split()
