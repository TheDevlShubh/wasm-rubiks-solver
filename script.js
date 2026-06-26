// The 6 standard Rubik's cube colors and their corresponding face letters
const colors = ['white', 'orange', 'green', 'red', 'blue', 'yellow'];
const faces = ['U', 'L', 'F', 'R', 'B', 'D'];

// We need a map to quickly look up which letter belongs to which color
const colorToLetter = {
    'white': 'U',
    'orange': 'L',
    'green': 'F',
    'red': 'R',
    'blue': 'B',
    'yellow': 'D'
};

// 1. Build the Grid
faces.forEach((faceName, faceIndex) => {
    const faceDiv = document.getElementById(`face-${faceName}`);
    faceDiv.innerHTML = ''; 
    
    for (let i = 0; i < 9; i++) {
        const sticker = document.createElement('div');
        sticker.className = 'sticker';
        
        let currentColorIndex = faceIndex; 
        
        // Visually set the color
        sticker.style.backgroundColor = colors[currentColorIndex];
        // Programmatically store the color name for easy retrieval later
        sticker.dataset.colorName = colors[currentColorIndex];

        sticker.addEventListener('click', () => {
            if (i === 4) return; // Don't change center pieces
            
            currentColorIndex = (currentColorIndex + 1) % colors.length;
            
            // Update both the visual style AND our hidden data variable
            sticker.style.backgroundColor = colors[currentColorIndex];
            sticker.dataset.colorName = colors[currentColorIndex];
        });

        faceDiv.appendChild(sticker);
    }
});

// 2. Read the State
function getCubeStateString() {
    // Kociemba's algorithm expects faces in this exact order: U, R, F, D, L, B
    const kociembaOrder = ['U', 'R', 'F', 'D', 'L', 'B'];
    let stateString = "";

    kociembaOrder.forEach(faceName => {
        const faceDiv = document.getElementById(`face-${faceName}`);
        const stickers = faceDiv.children; // Get the 9 stickers inside this face
        
        for (let i = 0; i < 9; i++) {
            // Read our hidden data variable
            const color = stickers[i].dataset.colorName;
            // Convert the color to its face letter and add it to the string
            stateString += colorToLetter[color];
        }
    });

    return stateString;
}

// 3. REVERSE MAPPER (String -> Grid)
function loadStateToGrid(stateString) {
    const kociembaOrder = ['U', 'R', 'F', 'D', 'L', 'B'];
    
    // Reverse dictionary: Letter -> Color
    const letterToColor = {
        'U': 'white', 'L': 'orange', 'F': 'green', 
        'R': 'red', 'B': 'blue', 'D': 'yellow'
    };

    let stringIndex = 0;
    
    kociembaOrder.forEach(faceName => {
        const faceDiv = document.getElementById(`face-${faceName}`);
        const stickers = faceDiv.children;
        
        for (let i = 0; i < 9; i++) {
            const letter = stateString[stringIndex];
            const color = letterToColor[letter];
            
            // Paint the visual grid
            stickers[i].style.backgroundColor = color;
            // Update the hidden data so the Solver can read it later
            stickers[i].dataset.colorName = color;
            
            stringIndex++;
        }
    });
    
    // Clean up the 3D player when a new scramble is applied so it's clean
    const oldContainer = document.getElementById('player-container');
    if (oldContainer) {
        oldContainer.remove();
    }
    document.getElementById('solutionOutput').innerText = "Solution will appear here...";
}

// 4. THE MATHEMATICALLY PERFECT SCRAMBLER
function generateValidScramble() {
    // Start with a mathematically perfect solved cube
    let state = "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB".split("");

    // Helper function: Cycles 4 facelets around the cube
    const cycle = (i1, i2, i3, i4) => {
        let temp = state[i1]; 
        state[i1] = state[i4]; 
        state[i4] = state[i3]; 
        state[i3] = state[i2]; 
        state[i2] = temp;
    };

    // Helper function: Rotates the 9 stickers of a specific face clockwise
    const rotateFace = (start) => {
        cycle(start, start + 2, start + 8, start + 6); // Corners
        cycle(start + 1, start + 5, start + 7, start + 3); // Edges
    };

    // The exact index mappings for the 6 standard 90-degree clockwise turns
    const moves = [
        () => { rotateFace(0);  cycle(18, 36, 45, 9);  cycle(19, 37, 46, 10); cycle(20, 38, 47, 11); }, // U Turn
        () => { rotateFace(9);  cycle(8, 45, 35, 26);  cycle(5, 48, 32, 23);  cycle(2, 51, 29, 20);  }, // R Turn
        () => { rotateFace(18); cycle(6, 9, 29, 44);   cycle(7, 12, 28, 41);  cycle(8, 15, 27, 38);  }, // F Turn
        () => { rotateFace(27); cycle(24, 15, 51, 42); cycle(25, 16, 52, 43); cycle(26, 17, 53, 44); }, // D Turn
        () => { rotateFace(36); cycle(0, 18, 27, 53);  cycle(3, 21, 30, 50);  cycle(6, 24, 33, 47);  }, // L Turn
        () => { rotateFace(45); cycle(2, 36, 33, 17);  cycle(1, 39, 34, 14);  cycle(0, 42, 35, 11);  }  // B Turn
    ];

    // Simulate 25 random standard moves on the array
    for (let i = 0; i < 25; i++) {
        moves[Math.floor(Math.random() * moves.length)]();
    }

    return state.join("");
}


// 5. Connect the Buttons to WebAssembly
Module.onRuntimeInitialized = () => {
    console.log("C++ Engine is fully loaded and ready!");

    // --- THE SCRAMBLE BUTTON ---
    document.getElementById('scrambleBtn').addEventListener('click', () => {
        // Generate a 100% valid state
        const selectedScramble = generateValidScramble();
        
        // Paint it to the screen!
        loadStateToGrid(selectedScramble);
        console.log("Loaded perfect random scramble to grid.");
    });

    // --- THE SOLVE BUTTON ---
    document.getElementById('solveBtn').addEventListener('click', () => {
        const currentState = getCubeStateString();
        console.log("Sending state to C++:", currentState);
        
        const resultPtr = Module.ccall(
            'getSolution', 
            'number',      
            ['string'],    
            [currentState] 
        );
        
        const solutionString = Module.UTF8ToString(resultPtr);
        document.getElementById('solutionOutput').innerText = "Solution: " + solutionString;
        
        // 1. Completely remove the old player container if it exists
        const oldContainer = document.getElementById('player-container');
        if (oldContainer) {
            oldContainer.remove();
        }
        
        // 2. Build a new container to hold both the 3D cube and the text viewer
        const container = document.createElement('div');
        container.id = 'player-container';
        container.style.maxWidth = '500px';
        container.style.margin = '20px auto';
        
        // 3. Build the 3D Player (using the correct anchor attribute!)
        const player = document.createElement('twisty-player');
        player.id = 'main-player';
        player.puzzle = '3x3x3';
        player.setAttribute('control-panel', 'bottom-row');
        player.setAttribute('experimental-setup-anchor', 'end'); // Forces it to end solved!
        player.setAttribute('alg', solutionString);
        player.style.display = 'block';
        player.style.width = '100%';
        player.style.height = '400px';
        
        // 4. Build the Text Viewer and link it to the player
        const viewer = document.createElement('twisty-alg-viewer');
        viewer.setAttribute('for', 'main-player'); // Links to the player's ID
        viewer.style.display = 'block';
        viewer.style.marginTop = '15px';
        viewer.style.fontSize = '1.5rem';
        viewer.style.textAlign = 'center';
        
        // 5. Put them together and attach them to the page
        container.appendChild(player);
        container.appendChild(viewer);
        document.getElementById('solutionOutput').after(container);
    });
};