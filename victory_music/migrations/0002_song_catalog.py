from django.db import migrations

TITLES = (
    "আমার সোনার বাংলা",
    "এক সাগর রক্তের বিনিময়ে",
    "জয় বাংলা, বাংলার জয়",
    "মোরা একটি ফুলকে বাঁচাবো বলে যুদ্ধ করি",
    "পূর্ব দিগন্তে সূর্য উঠেছে",
    "সালাম সালাম হাজার সালাম",
    "কারার ঐ লৌহকপাট",
    "ধনধান্যে পুষ্পে ভরা",
    "ও আমার দেশের মাটি",
    "বাংলার মাটি বাংলার জল",
    "আমার ভাইয়ের রক্তে রাঙানো",
    "শোনো একটি মুজিবরের থেকে",
    "তীর হারা এই ঢেউয়ের সাগর",
    "নোঙর তোলো তোলো",
    "একটি বাংলাদেশ তুমি জাগ্রত জনতার",
    "এমন দেশটি কোথাও খুঁজে পাবে নাকো তুমি",
    "বাংলাদেশ আমার বাংলাদেশ",
    "বাংলার হিন্দু বাংলার বৌদ্ধ",
    "আমার পরিচয়",
    "স্বাধীনতা তুমি",
    "মুক্তির মন্দির সোপানতলে",
    "ও আমার বাংলা মা তোর",
    "জনতার সংগ্রাম চলবেই",
    "রক্ত দিয়ে নাম লিখেছি",
    "হায়রে আমার মন মাতানো দেশ",
    "সব কটা জানালা খুলে দাও না",
    "তুমি কি দেখেছো কভু জীবনের পরাজয়",
    "একবার যেতে দে না আমার ছোট্ট সোনার গাঁয়",
    "বিজয় নিশান উড়ছে ওই",
    "ওরা ১১ জন",
)


def seed(apps, schema_editor):
    songs = apps.get_model("victory_music", "Song").objects.using(
        schema_editor.connection.alias
    )
    songs.bulk_create(
        [songs.model(title=title) for title in TITLES], ignore_conflicts=True
    )


class Migration(migrations.Migration):
    dependencies = [("victory_music", "0001_initial")]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
