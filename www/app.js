let midiAccess = null;
let midiOutput = null;
let midiInput = null;
let midiChannel = 1;
let startNote = 36;

// Génération des 16 pads principaux
const mainPadsContainer = document.getElementById('main-pads');
for (let i = 0; i < 16; i++) {
    const pad = document.createElement('div');
    pad.className = 'main-pad';
    pad.dataset.note = startNote + i;
    pad.dataset.index = i;
    
    pad.addEventListener('touchstart', (e) => {
        e.preventDefault();
        activatePad(pad, true);
    }, { passive: false });

    pad.addEventListener('touchend', (e) => {
        e.preventDefault();
        activatePad(pad, false);
    }, { passive: false });

    pad.addEventListener('touchcancel', () => activatePad(pad, false));
    pad.addEventListener('mousedown', () => activatePad(pad, true));
    pad.addEventListener('mouseup', () => activatePad(pad, false));
    pad.addEventListener('mouseleave', () => activatePad(pad, false));

    mainPadsContainer.appendChild(pad);
}

// Génération des 8 pistes
const tracksList = document.getElementById('tracks-list');
const trackColors = ['#F44336', '#FF9800', '#FFEB3B', '#4CAF50', '#00BCD4', '#2196F3', '#9C27B0', '#880E4F'];
for (let i = 0; i < 8; i++) {
    const track = document.createElement('div');
    track.className = 'track-lane';
    track.innerHTML = `
        <span class="track-gear">⚙</span>
        <div class="track-waveform" style="background: ${trackColors[i]}40;"></div>
    `;
    tracksList.appendChild(track);
}

function activatePad(pad, isActive) {
    if (isActive) {
        pad.classList.add('active');
        sendMidiMessage('noteOn', parseInt(pad.dataset.note));
    } else {
        pad.classList.remove('active');
        sendMidiMessage('noteOff', parseInt(pad.dataset.note));
    }
}

function sendMidiMessage(type, note) {
    if (!midiOutput) return;

    const channel = midiChannel - 1;
    const velocity = type === 'noteOn' ? 127 : 0;
    const status = type === 'noteOn' ? (0x90 + channel) : (0x80 + channel);

    midiOutput.send([status, note, velocity]);
}

// Navigation entre onglets
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        tab.classList.add('active');
        document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
    });
});

// Initialisation MIDI
document.getElementById('init-midi-btn').addEventListener('click', async () => {
    try {
        midiAccess = await navigator.requestMIDIAccess();
        
        // Remplir les sélecteurs
        const inputSelect = document.getElementById('midi-input-select');
        const outputSelect = document.getElementById('midi-output-select');
        
        midiAccess.inputs.forEach(input => {
            const option = document.createElement('option');
            option.value = input.id;
            option.textContent = input.name;
            inputSelect.appendChild(option);
        });
        
        midiAccess.outputs.forEach(output => {
            const option = document.createElement('option');
            option.value = output.id;
            option.textContent = output.name;
            outputSelect.appendChild(option);
        });

        // Sélectionner automatiquement MIDIMITR si présent
        const midimitrOutput = Array.from(midiAccess.outputs.values()).find(out => 
            out.name.toLowerCase().includes('midimitr') || 
            out.name.toLowerCase().includes('network')
        );
        
        if (midimitrOutput) {
            outputSelect.value = midimitrOutput.id;
            midiOutput = midimitrOutput;
            document.getElementById('midi-badge').textContent = 'MIDIMITR CONNECTÉ';
        }

        // Écouter les entrées
        midiAccess.inputs.forEach(input => {
            input.onmidimessage = (e) => {
                console.log('MIDI reçu:', e.data);
            };
        });

        document.getElementById('init-midi-btn').textContent = 'MIDI Actif ✓';
        document.getElementById('init-midi-btn').style.background = '#4CAF50';
        
    } catch (error) {
        console.error('Échec MIDI:', error);
        document.getElementById('init-midi-btn').textContent = 'Échec MIDI';
    }
});

// Mise à jour des paramètres
document.getElementById('midi-channel').addEventListener('change', (e) => {
    midiChannel = parseInt(e.target.value) || 1;
});

document.getElementById('start-note').addEventListener('change', (e) => {
    startNote = parseInt(e.target.value) || 36;
    document.querySelectorAll('.main-pad').forEach((pad, i) => {
        pad.dataset.note = startNote + i;
    });
});

// Empêcher le zoom/scroll sur iOS
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => {
    if (e.scale !== 1) e.preventDefault();
}, { passive: false });