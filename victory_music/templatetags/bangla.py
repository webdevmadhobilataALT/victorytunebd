from django import template

register = template.Library()

BANGLA_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")


@register.filter
def bangla_digits(value):
    """Show a number with Bengali digits, e.g. 30 -> ৩০."""
    return str(value).translate(BANGLA_DIGITS)
