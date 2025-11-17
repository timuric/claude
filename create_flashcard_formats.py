#!/usr/bin/env python3
"""
Create additional flashcard formats (CSV for Anki, HTML viewer).
"""

import json
import csv
import html

def create_csv(flashcards, output_file='dutch_flashcards.csv'):
    """Create CSV file compatible with Anki."""
    with open(output_file, 'w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f, delimiter=';')

        # Write header
        writer.writerow(['Dutch', 'English', 'Type', 'Pronunciation', 'Date'])

        for card in flashcards:
            dutch = card['dutch']
            english = card.get('english', '')
            card_type = card.get('type', '')
            pronunciation = card.get('pronunciation', '')
            date = card.get('source_date', '')[:10]  # Just the date part

            writer.writerow([dutch, english, card_type, pronunciation, date])

    print(f"✓ Created {output_file}")

def create_html(flashcards, output_file='dutch_flashcards.html'):
    """Create an interactive HTML viewer for flashcards."""

    html_content = """<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dutch Flashcards - Simone's Lessons</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }

        .container {
            max-width: 1200px;
            margin: 0 auto;
        }

        header {
            text-align: center;
            color: white;
            margin-bottom: 30px;
        }

        h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
        }

        .subtitle {
            font-size: 1.1em;
            opacity: 0.9;
        }

        .controls {
            background: white;
            padding: 20px;
            border-radius: 10px;
            margin-bottom: 20px;
            display: flex;
            gap: 15px;
            flex-wrap: wrap;
            align-items: center;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }

        .filter-group {
            display: flex;
            gap: 10px;
            align-items: center;
        }

        label {
            font-weight: 600;
            color: #333;
        }

        select, input {
            padding: 8px 12px;
            border: 2px solid #e0e0e0;
            border-radius: 5px;
            font-size: 14px;
        }

        .stats {
            margin-left: auto;
            font-weight: 600;
            color: #667eea;
        }

        .flashcards-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
            gap: 20px;
        }

        .flashcard {
            background: white;
            border-radius: 10px;
            padding: 25px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            cursor: pointer;
            transition: all 0.3s ease;
            position: relative;
            min-height: 150px;
        }

        .flashcard:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        }

        .flashcard.flipped .dutch {
            display: none;
        }

        .flashcard:not(.flipped) .english {
            display: none;
        }

        .dutch {
            font-size: 1.4em;
            font-weight: 600;
            color: #333;
            margin-bottom: 10px;
        }

        .english {
            font-size: 1.2em;
            color: #555;
            margin-bottom: 10px;
        }

        .type-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.75em;
            font-weight: 600;
            text-transform: uppercase;
            margin-bottom: 10px;
        }

        .type-verb { background: #e3f2fd; color: #1976d2; }
        .type-noun { background: #f3e5f5; color: #7b1fa2; }
        .type-phrase { background: #fff3e0; color: #f57c00; }
        .type-modal_verb { background: #e8f5e9; color: #388e3c; }
        .type-vocabulary { background: #fce4ec; color: #c2185b; }
        .type-greeting { background: #fff9c4; color: #f57f17; }

        .pronunciation {
            font-size: 0.9em;
            color: #888;
            font-style: italic;
        }

        .hint {
            text-align: center;
            color: white;
            margin-top: 20px;
            opacity: 0.8;
        }

        @media (max-width: 768px) {
            .flashcards-grid {
                grid-template-columns: 1fr;
            }

            .controls {
                flex-direction: column;
                align-items: stretch;
            }

            .stats {
                margin-left: 0;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>🇳🇱 Dutch Flashcards</h1>
            <p class="subtitle">From Simone Klink's Dutch Lessons</p>
        </header>

        <div class="controls">
            <div class="filter-group">
                <label for="typeFilter">Filter by type:</label>
                <select id="typeFilter">
                    <option value="all">All Types</option>
                    <option value="verb">Verbs</option>
                    <option value="noun">Nouns</option>
                    <option value="phrase">Phrases</option>
                    <option value="modal_verb">Modal Verbs</option>
                    <option value="vocabulary">Vocabulary</option>
                    <option value="greeting">Greetings</option>
                </select>
            </div>

            <div class="filter-group">
                <label for="searchBox">Search:</label>
                <input type="text" id="searchBox" placeholder="Type to search...">
            </div>

            <div class="stats">
                <span id="cardCount">0</span> cards
            </div>
        </div>

        <div class="flashcards-grid" id="flashcardsGrid">
            <!-- Flashcards will be inserted here -->
        </div>

        <p class="hint">💡 Click any card to flip it and see the translation</p>
    </div>

    <script>
        const flashcards = """ + json.dumps(flashcards, ensure_ascii=False) + """;

        const grid = document.getElementById('flashcardsGrid');
        const typeFilter = document.getElementById('typeFilter');
        const searchBox = document.getElementById('searchBox');
        const cardCount = document.getElementById('cardCount');

        function renderFlashcards(cards) {
            grid.innerHTML = '';

            cards.forEach((card, index) => {
                const cardDiv = document.createElement('div');
                cardDiv.className = 'flashcard';
                cardDiv.dataset.index = index;

                const typeBadge = document.createElement('div');
                typeBadge.className = `type-badge type-${card.type}`;
                typeBadge.textContent = card.type.replace('_', ' ');

                const dutchDiv = document.createElement('div');
                dutchDiv.className = 'dutch';
                dutchDiv.textContent = card.dutch;

                const englishDiv = document.createElement('div');
                englishDiv.className = 'english';
                englishDiv.textContent = card.english || '(phrase - practice speaking)';

                cardDiv.appendChild(typeBadge);
                cardDiv.appendChild(dutchDiv);
                cardDiv.appendChild(englishDiv);

                if (card.pronunciation) {
                    const pronDiv = document.createElement('div');
                    pronDiv.className = 'pronunciation';
                    pronDiv.textContent = `Sounds like: ${card.pronunciation}`;
                    cardDiv.appendChild(pronDiv);
                }

                cardDiv.addEventListener('click', () => {
                    cardDiv.classList.toggle('flipped');
                });

                grid.appendChild(cardDiv);
            });

            cardCount.textContent = cards.length;
        }

        function filterCards() {
            const type = typeFilter.value;
            const search = searchBox.value.toLowerCase();

            const filtered = flashcards.filter(card => {
                const matchesType = type === 'all' || card.type === type;
                const matchesSearch = !search ||
                    card.dutch.toLowerCase().includes(search) ||
                    (card.english && card.english.toLowerCase().includes(search));

                return matchesType && matchesSearch;
            });

            renderFlashcards(filtered);
        }

        typeFilter.addEventListener('change', filterCards);
        searchBox.addEventListener('input', filterCards);

        // Initial render
        renderFlashcards(flashcards);
    </script>
</body>
</html>
"""

    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(html_content)

    print(f"✓ Created {output_file}")

def main():
    # Load flashcards
    with open('dutch_flashcards.json', 'r', encoding='utf-8') as f:
        data = json.load(f)

    flashcards = data['flashcards']

    # Create formats
    create_csv(flashcards)
    create_html(flashcards)

    print(f"\n📚 Created flashcard files:")
    print(f"   - dutch_flashcards.json (structured data)")
    print(f"   - dutch_flashcards.csv (import to Anki)")
    print(f"   - dutch_flashcards.html (interactive viewer)")
    print(f"\n💡 Open dutch_flashcards.html in your browser to study!")

if __name__ == '__main__':
    main()
