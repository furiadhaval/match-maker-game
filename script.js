document.addEventListener('DOMContentLoaded', () => {
    const boysColumn = document.getElementById('boys-column');
    const girlsColumn = document.getElementById('girls-column');
    const svg = document.getElementById('match-svg');
    const checkButton = document.getElementById('check-button');
    const levelIndicator = document.getElementById('level-indicator');
    const statusMessage = document.getElementById('status-message');
    const instructionsDiv = document.getElementById('instructions');
    const gameInterfaceDiv = document.getElementById('game-interface');
    const startGameButton = document.getElementById('start-game-button');

    let n = 2;
    let selectedPerson = null;
    let currentMatching = {}; // Stores { 'boyName': 'girlName' }
    let preferences = {}; // Stores { 'B1': ['G2', 'G1'], 'G1': ['B1', 'B2'] }
    let matchLines = {}; // Stores { 'B1-G2': lineElement }

    // --- New Functionality ---
    startGameButton.addEventListener('click', () => {
        instructionsDiv.style.display = 'none';
        gameInterfaceDiv.style.display = 'block';
        startNewGame();
    });
    // --- End of New Functionality ---

    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    function createPreferenceLists() {
        preferences = {};
        const boys = [];
        const girls = [];
        for (let i = 1; i <= n; i++) {
            boys.push(`B${i}`);
            girls.push(`G${i}`);
        }

        boys.forEach(boy => {
            preferences[boy] = shuffleArray([...girls]);
        });
        girls.forEach(girl => {
            preferences[girl] = shuffleArray([...boys]);
        });
    }

    function renderBoard() {
        boysColumn.innerHTML = '<h2>Boys</h2>';
        girlsColumn.innerHTML = '<h2>Girls</h2>';
        svg.innerHTML = ''; // Clear previous lines
        currentMatching = {};
        matchLines = {};
        checkButton.textContent = 'Check Matching';
        checkButton.disabled = true;
        statusMessage.textContent = '';
        selectedPerson = null;

        const boys = [];
        const girls = [];
        for (let i = 1; i <= n; i++) {
            boys.push(`B${i}`);
            girls.push(`G${i}`);
        }

        boys.forEach(boy => {
            const personDiv = createPersonElement(boy, preferences[boy], 'boy');
            boysColumn.appendChild(personDiv);
        });

        girls.forEach(girl => {
            const personDiv = createPersonElement(girl, preferences[girl], 'girl');
            girlsColumn.appendChild(personDiv);
        });
    }

    function createPersonElement(name, list, gender) {
        const personDiv = document.createElement('div');
        personDiv.classList.add('person', gender);

        const vertexDiv = document.createElement('div');
        vertexDiv.classList.add('vertex');
        vertexDiv.textContent = name;
        vertexDiv.dataset.name = name;
        vertexDiv.dataset.gender = gender;
        if (gender === 'girl') {
            vertexDiv.classList.add('girl-color');
        }
        vertexDiv.addEventListener('click', handlePersonClick);

        const preferencesDiv = document.createElement('div');
        preferencesDiv.classList.add('preferences');
        preferencesDiv.textContent = `Prefers: ${list.join(', ')}`;

        if (gender === 'boy') {
            personDiv.appendChild(preferencesDiv);
            personDiv.appendChild(vertexDiv);
        } else {
            personDiv.appendChild(vertexDiv);
            personDiv.appendChild(preferencesDiv);
        }

        return personDiv;
    }

    function handlePersonClick(event) {
        const clickedPerson = event.currentTarget;
        if (selectedPerson) {
            // A person is already selected, now try to make a match
            if (selectedPerson.dataset.gender !== clickedPerson.dataset.gender) {
                // Not same-sex, proceed
                const boyDiv = selectedPerson.dataset.gender === 'boy' ? selectedPerson : clickedPerson;
                const girlDiv = selectedPerson.dataset.gender === 'girl' ? selectedPerson : clickedPerson;
                const boyName = boyDiv.dataset.name;
                const girlName = girlDiv.dataset.name;

                // Remove previous matches for both partners
                if (currentMatching[boyName]) {
                    deleteMatch(boyName, currentMatching[boyName]);
                }
                const oldBoyPartner = Object.keys(currentMatching).find(b => currentMatching[b] === girlName);
                if (oldBoyPartner) {
                    deleteMatch(oldBoyPartner, girlName);
                }

                // Create new match
                createMatch(boyName, girlName, boyDiv, girlDiv);
            }
            // Reset selection
            selectedPerson = null;
        } else {
            // First person selected
            selectedPerson = clickedPerson;
        }
    }

    function createMatch(boyName, girlName, boyDiv, girlDiv) {
        // Update data model
        currentMatching[boyName] = girlName;
        
        // Create visual edge
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const boyRect = boyDiv.getBoundingClientRect();
        const girlRect = girlDiv.getBoundingClientRect();
        const svgRect = svg.getBoundingClientRect();
        
        line.setAttribute('x1', boyRect.right - svgRect.left);
        line.setAttribute('y1', boyRect.top + boyRect.height / 2 - svgRect.top);
        line.setAttribute('x2', girlRect.left - svgRect.left);
        line.setAttribute('y2', girlRect.top + girlRect.height / 2 - svgRect.top);
        line.setAttribute('class', 'match-line');
        line.dataset.boy = boyName;
        line.dataset.girl = girlName;
        
        line.addEventListener('click', () => {
            deleteMatch(boyName, girlName);
        });
        
        svg.appendChild(line);
        matchLines[`${boyName}-${girlName}`] = line;
        
        // Check for complete matching
        if (Object.keys(currentMatching).length === n) {
            checkButton.disabled = false;
        }
    }

    function deleteMatch(boyName, girlName) {
        // Remove from data model
        delete currentMatching[boyName];

        // Remove from SVG
        const line = matchLines[`${boyName}-${girlName}`];
        if (line) {
            svg.removeChild(line);
        }
        delete matchLines[`${boyName}-${girlName}`];
        
        // Disable check button if matching is incomplete
        checkButton.disabled = true;
    }

    checkButton.addEventListener('click', () => {
        if (checkButton.textContent === 'Next Level') {
            n++;
            levelIndicator.textContent = `Level: ${n - 1} (n=${n})`;
            startNewGame();
        } else {
            checkRogueCouples();
        }
    });

    function getPartner(person, matching) {
        // Check if person is a boy
        if (person.startsWith('B')) {
            return matching[person];
        }
        // Check if person is a girl
        const boy = Object.keys(matching).find(b => matching[b] === person);
        return boy;
    }

    function getPreferenceRank(person, preferredPartner, allPreferences) {
        const list = allPreferences[person];
        return list.indexOf(preferredPartner);
    }

    function checkRogueCouples() {
        let isStable = true;
        let rogueFound = false;
        const roguePairs = [];
        
        // Remove rogue highlighting
        document.querySelectorAll('.vertex').forEach(v => v.classList.remove('rogue'));

        for (const boy in preferences) {
            const boyPartner = currentMatching[boy];
            if (!boyPartner) continue;

            const boyPrefList = preferences[boy];
            for (const girl of boyPrefList) {
                if (girl === boyPartner) {
                    break; // Found current partner, so no one ranked higher is a rogue couple
                }

                const girlPartner = getPartner(girl, currentMatching);
                if (!girlPartner) continue;

                // Check if the girl prefers this boy over her current partner
                const girlPrefList = preferences[girl];
                const rankOfBoy = getPreferenceRank(girl, boy, preferences);
                const rankOfHerPartner = getPreferenceRank(girl, girlPartner, preferences);
                
                if (rankOfBoy < rankOfHerPartner) {
                    // This pair (boy, girl) is a rogue couple!
                    isStable = false;
                    rogueFound = true;
                    roguePairs.push({ boy: boy, girl: girl });
                }
            }
        }

        if (isStable) {
            statusMessage.textContent = '✅ Stable Matching Found! 🎉';
            statusMessage.classList.remove('error');
            statusMessage.classList.add('success');
            checkButton.textContent = 'Next Level';
        } else {
            statusMessage.textContent = '❌ Rogue couple found! Keep trying.';
            statusMessage.classList.remove('success');
            statusMessage.classList.add('error');
            // Highlight the rogue couples
            roguePairs.forEach(pair => {
                document.querySelector(`[data-name="${pair.boy}"]`).classList.add('rogue');
                document.querySelector(`[data-name="${pair.girl}"]`).classList.add('rogue');
            });
        }
    }

    function startNewGame() {
        createPreferenceLists();
        renderBoard();
        levelIndicator.textContent = `Level: ${n} (n=${n})`;
    }

    // Don't start the game automatically on load, wait for the button click
    // startNewGame();
});