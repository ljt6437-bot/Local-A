document.addEventListener('DOMContentLoaded', () => {
    const table = document.getElementById('predictionTable');
    const size = 12;
    let lastCell = null;
    let transitions = Array.from({length: size}, () => Array.from({length: size}, () => Array(size).fill(0).map(() => Array(size).fill(0))));
    let counts = Array.from({length: size}, () => Array(size).fill(0));
    let candidates = [];
    let currentIndex = 0;
    let mouseX = 0, mouseY = 0;
    let catchCount = 0;
    let catchTimes = Array.from({length: size}, () => Array(size).fill(0));
    let lastCatchStart = null;
    let lastCaughtCell = null;

    // Speed slider
    const speedSlider = document.getElementById('speedSlider');
    const speedValue = document.getElementById('speedValue');
    speedSlider.addEventListener('input', () => {
        speedValue.textContent = speedSlider.value;
    });

    // Score display
    const scoreDiv = document.getElementById('score');

    // Mouse tracking
    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    // Generate table
    for (let i = 0; i < size; i++) {
        const row = document.createElement('tr');
        for (let j = 0; j < size; j++) {
            const cell = document.createElement('td');
            cell.id = `cell-${i}-${j}`;
            cell.style.width = '40px';
            cell.style.height = '40px';
            cell.style.border = '1px solid #000';
            cell.style.textAlign = 'center';
            cell.style.cursor = 'pointer';
            cell.textContent = '0.0s';
            row.appendChild(cell);
        }
        table.appendChild(row);
    }

    // Initialize candidates
    for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
            candidates.push({i, j, category: 0});
        }
    }

    // Function to get cell element
    function getCell(i, j) {
        return document.getElementById(`cell-${i}-${j}`);
    }

    // Function to check if mouse is over a cell
    function isMouseOver(cell) {
        const rect = cell.getBoundingClientRect();
        return mouseX >= rect.left && mouseX <= rect.right && mouseY >= rect.top && mouseY <= rect.bottom;
    }

    // Function to update probabilities
    function updateProbabilities(fromI, fromJ, toI, toJ) {
        transitions[fromI][fromJ][toI][toJ]++;
        counts[fromI][fromJ]++;
    }

    // Function to update displays
    function updateDisplays() {
        for (let i = 0; i < size; i++) {
            for (let j = 0; j < size; j++) {
                getCell(i, j).textContent = (catchTimes[i][j] / 1000).toFixed(1) + 's';
            }
        }
    }

    // Function to generate candidates in priority order
    function generateCandidates() {
        candidates = [];
        let included = new Set();

        // 1. Previously found boxes, sorted by longest time to least
        let caughtCells = [];
        for (let i = 0; i < size; i++) {
            for (let j = 0; j < size; j++) {
                if (catchTimes[i][j] > 0) {
                    caughtCells.push({i, j});
                    included.add(`${i},${j}`);
                }
            }
        }
        caughtCells.sort((a, b) => catchTimes[b.i][b.j] - catchTimes[a.i][a.j]);
        candidates = candidates.concat(caughtCells);

        if (lastCaughtCell) {
            // 2. Surrounding boxes in layers: +1, +2, etc. in east, west, north, south
            let maxD = Math.max(lastCaughtCell.i, size - 1 - lastCaughtCell.i, lastCaughtCell.j, size - 1 - lastCaughtCell.j);
            for (let d = 1; d <= maxD; d++) {
                // East
                let j = lastCaughtCell.j + d;
                if (j < size) {
                    let key = `${lastCaughtCell.i},${j}`;
                    if (!included.has(key)) {
                        candidates.push({i: lastCaughtCell.i, j});
                        included.add(key);
                    }
                }
                // West
                j = lastCaughtCell.j - d;
                if (j >= 0) {
                    let key = `${lastCaughtCell.i},${j}`;
                    if (!included.has(key)) {
                        candidates.push({i: lastCaughtCell.i, j});
                        included.add(key);
                    }
                }
                // North
                let i = lastCaughtCell.i - d;
                if (i >= 0) {
                    let key = `${i},${lastCaughtCell.j}`;
                    if (!included.has(key)) {
                        candidates.push({i, j: lastCaughtCell.j});
                        included.add(key);
                    }
                }
                // South
                i = lastCaughtCell.i + d;
                if (i < size) {
                    let key = `${i},${lastCaughtCell.j}`;
                    if (!included.has(key)) {
                        candidates.push({i, j: lastCaughtCell.j});
                        included.add(key);
                    }
                }
            }

            // 3. Surrounding rows and columns +-1 (entire)
            for (let di = -1; di <= 1; di += 2) {
                let ri = lastCaughtCell.i + di;
                if (ri >= 0 && ri < size) {
                    for (let j = 0; j < size; j++) {
                        let key = `${ri},${j}`;
                        if (!included.has(key)) {
                            candidates.push({i: ri, j});
                            included.add(key);
                        }
                    }
                }
            }
            for (let dj = -1; dj <= 1; dj += 2) {
                let cj = lastCaughtCell.j + dj;
                if (cj >= 0 && cj < size) {
                    for (let i = 0; i < size; i++) {
                        let key = `${i},${cj}`;
                        if (!included.has(key)) {
                            candidates.push({i, j: cj});
                            included.add(key);
                        }
                    }
                }
            }
        }

        // 4. Brute force: remaining cells in row-major order
        for (let i = 0; i < size; i++) {
            for (let j = 0; j < size; j++) {
                let key = `${i},${j}`;
                if (!included.has(key)) {
                    candidates.push({i, j});
                }
            }
        }
    }

    // Function to highlight current candidate
    function highlightCurrent() {
        // Clear highlights
        for (let i = 0; i < size; i++) {
            for (let j = 0; j < size; j++) {
                const cell = getCell(i, j);
                if (catchTimes[i][j] > 0) {
                    cell.style.backgroundColor = 'lightgrey';
                } else {
                    cell.style.backgroundColor = '';
                }
            }
        }
        if (candidates.length > 0) {
            const current = candidates[currentIndex];
            getCell(current.i, current.j).style.backgroundColor = 'yellow';
        }
    }

    // Animation loop
    let lastCheck = 0;
    function animate() {
        const now = Date.now();
        const checkInterval = parseInt(speedSlider.value);
        if (now - lastCheck > checkInterval) {
            if (candidates.length > 0) {
                const currentCell = getCell(candidates[currentIndex].i, candidates[currentIndex].j);
                if (isMouseOver(currentCell)) {
                    if (lastCatchStart === null) {
                        lastCatchStart = now;
                    }
                    catchCount++;
                    scoreDiv.textContent = `Catches: ${catchCount}`;
                } else {
                    if (lastCatchStart !== null) {
                        const duration = now - lastCatchStart;
                        const cell = candidates[currentIndex];
                        catchTimes[cell.i][cell.j] += duration;
                        lastCaughtCell = {i: cell.i, j: cell.j};
                        lastCatchStart = null;
                        updateDisplays();
                        generateCandidates(); // Regenerate after catch
                        currentIndex = 0;
                    }
                    currentIndex = (currentIndex + 1) % candidates.length;
                    highlightCurrent();
                }
            }
            lastCheck = now;
        }
        requestAnimationFrame(animate);
    }
    animate();

    // Initial generate
    generateCandidates();
    currentIndex = 0;

    // Add event listeners
    for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
            const cell = getCell(i, j);
            cell.addEventListener('mouseenter', () => {
                if (lastCell && (lastCell.i !== i || lastCell.j !== j)) {
                    updateProbabilities(lastCell.i, lastCell.j, i, j);
                }
                lastCell = {i, j};
                updateDisplays();
            });
        }
    }
});