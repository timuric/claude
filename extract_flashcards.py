#!/usr/bin/env python3
"""
Extract Dutch vocabulary and phrases from Simone's emails to create flashcards.
"""

import json
import re
from typing import List, Dict, Set, Tuple, Optional

def clean_text(text: str) -> str:
    """Clean up text formatting."""
    text = re.sub(r'\[mailto:[^\]]+\]', '', text)
    text = re.sub(r'\s+', ' ', text)
    text = text.strip()
    return text

def is_valid_entry(dutch: str, english: str) -> bool:
    """Check if a flashcard entry is valid."""
    # Skip if too long or too short
    if len(dutch) > 100 or len(english) > 100:
        return False
    if len(dutch) < 2 or len(english) < 2:
        return False

    # Skip entries with unwanted content
    skip_patterns = [
        r'pagina\s+\d+',  # Page numbers
        r'opdracht\s+\d+',  # Assignment numbers
        r'oefening\s+\d+',  # Exercise numbers
        r'hoofdstuk\s+\d+',  # Chapter numbers
        r'€\s*\d+',  # Prices
        r'^\d+\.',  # Numbered lists
        r'^[)\(]',  # Starting with parentheses
        r'[)\(]$',  # Ending with parentheses
        r'^\s*[–-]\s*',  # Starting with dash
    ]

    for pattern in skip_patterns:
        if re.search(pattern, dutch.lower()) or re.search(pattern, english.lower()):
            return False

    # Skip if it looks like a sentence continuation
    if dutch.startswith(('...', '…', ',', ';', ':', '!')):
        return False

    return True

def extract_simple_pairs(text: str) -> List[Tuple[str, str, Optional[str]]]:
    """Extract simple word/phrase = translation pairs."""
    results = []

    # Pattern: "word = translation" or "word – translation"
    # Look for clear vocabulary entries
    patterns = [
        # Modal verbs and clear verb translations
        r'([A-Z][a-zë]+(?:\s+[a-zë]+)?)\s+[–-]\s+(to\s+[a-z\s]+(?:/[a-z\s]+)?)',
        # Nouns with articles
        r'((?:De|Het|Een)\s+[a-zë]+(?:\s+[a-zë]+)?)\s+[–-]\s+([a-z][a-z\s]+)',
        # Simple translations
        r'^([A-Z][a-zë]+(?:\s+[a-zë]+)?)\s*=\s*([a-z][a-z\s]+(?:\s+\([^)]+\))?)',
        # Word with clear translation
        r'([A-Z][a-z]+)\s+[–-]\s+([a-z][a-z\s]+)(?:\s|$)',
    ]

    for pattern in patterns:
        for match in re.finditer(pattern, text, re.MULTILINE):
            dutch = clean_text(match.group(1))
            english = clean_text(match.group(2))

            if is_valid_entry(dutch, english):
                # Extract pronunciation if present
                pron = None
                pron_match = re.search(r"sounds like (\w+)", english)
                if pron_match:
                    pron = pron_match.group(1)
                    english = re.sub(r'\s*sounds like \w+\s*', '', english).strip()

                results.append((dutch, english, pron))

    return results

def extract_explicit_pairs(text: str) -> List[Tuple[str, str, Optional[str]]]:
    """Extract pairs with explicit equals sign or dash."""
    results = []

    # Split by common delimiters
    lines = text.split('\n')

    for line in lines:
        # Look for clear "Dutch = English" or "Dutch – English" patterns
        parts = re.split(r'\s+[=–]\s+', line, maxsplit=1)
        if len(parts) == 2:
            dutch, english = parts
            dutch = clean_text(dutch)
            english = clean_text(english)

            # Further split English part if it contains multiple items
            english = english.split('!')[0].split('?')[0].split('.')[0]
            english = clean_text(english)

            if is_valid_entry(dutch, english):
                results.append((dutch, english, None))

    return results

def extract_modal_verbs(text: str) -> List[Dict]:
    """Extract modal verbs section."""
    flashcards = []

    modal_verbs = {
        'Mogen': 'to be allowed to / may',
        'Willen': 'to want',
        'Moeten': 'must / have to',
        'Kunnen': 'can / to be able to',
        'Zullen': 'shall / will'
    }

    for dutch, english in modal_verbs.items():
        if dutch in text:
            flashcards.append({
                "dutch": dutch,
                "english": english,
                "type": "modal_verb"
            })

    return flashcards

def extract_phrases(text: str) -> List[Dict]:
    """Extract common phrases."""
    phrases = []

    # Look for question patterns
    phrase_patterns = [
        (r'Heb je zin om[^?]+\?', 'phrase'),
        (r'Zullen we[^?]+\?', 'phrase'),
        (r'Zal ik[^?]+\?', 'phrase'),
        (r'Ga je mee[^?]+\?', 'phrase'),
        (r'Hoe gaat het[^?]+\?', 'greeting'),
        (r'Wat vind je van[^?]+\?', 'phrase'),
    ]

    for pattern, ptype in phrase_patterns:
        for match in re.finditer(pattern, text):
            phrase = clean_text(match.group(0))
            if len(phrase) < 80:
                phrases.append({
                    "dutch": phrase,
                    "type": ptype
                })

    return phrases

def extract_flashcards(email_body: str) -> List[Dict[str, str]]:
    """Extract vocabulary and phrases from email body."""
    flashcards = []

    # Extract modal verbs
    flashcards.extend(extract_modal_verbs(email_body))

    # Extract explicit pairs
    for dutch, english, pron in extract_explicit_pairs(email_body):
        card = {
            "dutch": dutch,
            "english": english,
            "type": "vocabulary"
        }

        # Detect type
        if dutch.startswith(('De ', 'Het ', 'Een ')):
            card["type"] = "noun"
        elif 'to ' in english.lower()[:10]:
            card["type"] = "verb"

        if pron:
            card["pronunciation"] = pron

        flashcards.append(card)

    # Extract simple pairs
    for dutch, english, pron in extract_simple_pairs(email_body):
        card = {
            "dutch": dutch,
            "english": english,
            "type": "vocabulary"
        }

        if dutch.startswith(('De ', 'Het ', 'Een ')):
            card["type"] = "noun"
        elif 'to ' in english.lower()[:10]:
            card["type"] = "verb"

        if pron:
            card["pronunciation"] = pron

        flashcards.append(card)

    # Extract phrases
    flashcards.extend(extract_phrases(email_body))

    return flashcards

def deduplicate_flashcards(flashcards: List[Dict]) -> List[Dict]:
    """Remove duplicate flashcards based on Dutch text."""
    seen = set()
    unique_flashcards = []

    for card in flashcards:
        # Create a normalized key for comparison
        key = card["dutch"].lower().strip()
        if key not in seen:
            seen.add(key)
            unique_flashcards.append(card)

    return unique_flashcards

def main():
    # Load emails
    with open('simone_emails.json', 'r', encoding='utf-8') as f:
        data = json.load(f)

    all_flashcards = []

    # Process each email
    for email in data['emails']:
        email_id = email.get('id', 'unknown')
        email_date = email.get('date', 'unknown')
        email_subject = email.get('subject', '')
        body = email.get('body', '')

        # Skip emails without real content
        if '[Email' in body or not body or len(body) < 50:
            continue

        # Extract flashcards from this email
        flashcards = extract_flashcards(body)

        # Add metadata
        for card in flashcards:
            card['source_email_id'] = email_id
            card['source_date'] = email_date
            card['source_subject'] = email_subject

        all_flashcards.extend(flashcards)

    # Deduplicate
    unique_flashcards = deduplicate_flashcards(all_flashcards)

    # Sort by date (most recent first)
    unique_flashcards.sort(key=lambda x: x.get('source_date', ''), reverse=True)

    # Create output
    output = {
        "metadata": {
            "source": "Dutch lessons from Simone Klink",
            "generated_date": "2025-11-17",
            "total_flashcards": len(unique_flashcards),
            "description": "Flashcards extracted from Dutch lesson notes"
        },
        "flashcards": unique_flashcards
    }

    # Save to file
    with open('dutch_flashcards.json', 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f"✓ Extracted {len(unique_flashcards)} unique flashcards")

    # Print statistics
    types = {}
    for card in unique_flashcards:
        card_type = card.get('type', 'unknown')
        types[card_type] = types.get(card_type, 0) + 1

    print("\nFlashcard types:")
    for card_type, count in sorted(types.items(), key=lambda x: x[1], reverse=True):
        print(f"  {card_type}: {count}")

if __name__ == '__main__':
    main()
