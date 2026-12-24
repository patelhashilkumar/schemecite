"""The limits in public/eligibility.js are the ones the official pages state."""

import pytest

from ingest.parse import load_passages

RULES = {
    "pmsby": ["18 years", "70 years"],
    "pmjjby": ["between 18 to 50 Years"],
    "apy": ["minimum age of joining APY is 18 years and maximum is 40 years", "income tax payer"],
    "pm-sym": ["between 18 and 40 years", "₹15,000/- or less", "income tax payer"],
    "nsap-ignoaps": ["at least 60 years", "Below Poverty Line"],
    "ignwps": ["widow in the age group of 40-79 years", "below the poverty line"],
    "igndps": ["18 years and above", "more than 80%", "Below Poverty Line"],
    "pmuy": ["adult woman", "not having an LPG connection", "poor household"],
    "ganga-swarupa-pension": [
        "18 years or above",
        "₹1,20,000/- in rural",
        "₹1,50,000/- in urban",
        "widowed woman",
    ],
    "dpps": ["Resident of Punjab", "more than 50%", "Rs. 60,000/-"],
}


@pytest.mark.parametrize("scheme", RULES)
def test_limits_are_in_the_official_text(scheme):
    text = " ".join(
        p["text"] for p in load_passages() if p["schemeId"] == scheme and p["section"] == "eligibility"
    )
    for limit in RULES[scheme]:
        assert limit in text
