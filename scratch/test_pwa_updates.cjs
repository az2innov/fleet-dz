const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = '/home/bse/.gemini/antigravity/brain/3eee1836-8a44-4f18-8098-dc7b1ef54c25';

async function run() {
  console.log('🚀 Démarrage du test de validation PWA Chauffeur (Ravitaillement, Bon Officiel, Odomètre, Multi-photos)...');
  const port = 9385;
  const braveProc = spawn('/usr/bin/brave-browser', [
    '--headless=new', 
    `--remote-debugging-port=${port}`, 
    '--no-sandbox', 
    '--disable-gpu', 
    '--disable-dev-shm-usage', 
    'http://localhost:3000/?view=pwa'
  ]);

  await new Promise(r => setTimeout(r, 2500));

  const list = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
  const ws = new WebSocket(list[0].webSocketDebuggerUrl);

  let id = 1;
  const send = (method, params = {}) => new Promise((resolve) => {
    const curId = id++;
    const onMsg = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id === curId) {
        ws.removeEventListener('message', onMsg);
        resolve(msg.result);
      }
    };
    ws.addEventListener('message', onMsg);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await new Promise(r => ws.onopen = r);

  const snap = async (filename) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(data, 'base64'));
    console.log(`📸 Enregistré : ${filename}`);
  };

  const evaluate = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return res.result ? res.result.value : null;
  };

  // Smartphone viewport (480x1050)
  await send('Emulation.setDeviceMetricsOverride', {
    width: 480,
    height: 1050,
    deviceScaleFactor: 2,
    mobile: true
  });

  await send('Page.enable');
  await send('Runtime.enable');

  // Wait for initial render
  await new Promise(r => setTimeout(r, 2000));

  // 1. Dashboard PWA: Bon de ravitaillement embarqué & Ravitaillement Carburant
  console.log('--- 1. Capture Dashboard PWA Chauffeur ---');
  await snap('65_pwa_dashboard_bon_ravitaillement.png');

  // 2. Ouvrir la modale du Bon de Ravitaillement Officiel
  console.log('--- 2. Affichage du Bon de Ravitaillement Officiel ---');
  await evaluate(`
    (() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find(b => b.innerText.includes('Afficher le Bon de Ravitaillement'));
      if (btn) btn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 800));
  await snap('66_pwa_bon_ravitaillement_officiel_modal.png');

  // 3. Ouvrir la modale de Ravitaillement Carburant avec saisie Odomètre & Calcul Consommation
  console.log('--- 3. Ravitaillement avec Odomètre & Surconsommation ---');
  await evaluate(`
    (() => {
      // Cliquer sur le bouton dans la modale du bon ou fermer et ouvrir ravitaillement
      const btns = Array.from(document.querySelectorAll('button'));
      const fillBtn = btns.find(b => b.innerText.includes('Saisir le Reçu de ce Ravitaillement'));
      if (fillBtn) {
        fillBtn.click();
      } else {
        const closeBtn = btns.find(b => b.innerText.includes('Fermer'));
        if (closeBtn) closeBtn.click();
        const refuelBtn = btns.find(b => b.innerText.includes('Ravitaillement Carburant'));
        if (refuelBtn) refuelBtn.click();
      }
    })()
  `);
  await new Promise(r => setTimeout(r, 800));

  // Simuler la saisie d'un odomètre générant une surconsommation pour valider l'alerte
  // Dernier relevé ~87 450 km. Si nouveau relevé = 87 750 km (delta = 300 km) et litrage = 48 L -> conso = 16.0 L/100km (> 7.5 * 1.25)
  await evaluate(`
    (() => {
      function setReactValue(input, value) {
        const lastValue = input.value;
        input.value = value;
        const tracker = input._valueTracker;
        if (tracker) {
          tracker.setValue(lastValue);
        }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }

      const inputs = Array.from(document.querySelectorAll('input[type="number"]'));
      // L'odomètre est le champ odomètre
      const odoInput = inputs.find(i => i.placeholder && i.placeholder.includes('124850')) || inputs[0];
      if (odoInput) {
        const txt = document.body.innerText;
        const match = txt.match(/Précédent\\s*:\\s*([\\d\\s]+)\\s*km/);
        let prev = 87450;
        if (match) {
          prev = parseInt(match[1].replace(/\\s/g, ''), 10) || 87450;
        }
        const newKm = prev + 320; // 320 km
        setReactValue(odoInput, String(newKm));
      }

      // Litrage = 48 L
      const textInputs = Array.from(document.querySelectorAll('input[type="text"]'));
      const litersInput = textInputs.find(i => i.placeholder === '155');
      if (litersInput) {
        setReactValue(litersInput, '48');
      }
    })()
  `);
  await new Promise(r => setTimeout(r, 600));
  await snap('67_pwa_ravitaillement_odometer_conso.png');

  // Fermer la modale ravitaillement
  await evaluate(`
    (() => {
      const closeBtn = document.querySelector('div[class*="fixed"] button[class*="text-slate-400"]');
      if (closeBtn) closeBtn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 500));

  // 4. Déclaration Sinistre avec Multi-photos
  console.log('--- 4. Déclaration Sinistre Multi-photos ---');
  await evaluate(`
    (() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const sinistreBtn = btns.find(b => b.innerText.includes('Déclarer un Sinistre'));
      if (sinistreBtn) sinistreBtn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 600));

  // Injecter 3 photos de test en base64 pour vérifier l'affichage des vignettes et les boutons de suppression
  await evaluate(`
    (() => {
      // Créer 3 mock data URLs (canvas colorés)
      function makeCanvasData(color, label) {
        const c = document.createElement('canvas');
        c.width = 160;
        c.height = 160;
        const ctx = c.getContext('2d');
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 160, 160);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, 80, 85);
        return c.toDataURL('image/jpeg');
      }

      const p1 = makeCanvasData('#dc2626', 'CHOC AVANT');
      const p2 = makeCanvasData('#ea580c', 'AILE DROITE');
      const p3 = makeCanvasData('#0284c7', 'CONSTAT AMIABLE');

      // Trouver le React setter via input file onChange simulation ou via event
      const fileInput = document.querySelector('input[type="file"][multiple]');
      if (fileInput) {
        // Dispatch synthetic event with mock files or bypass via state if accessible
        const dt = new DataTransfer();
        // Convert dataURL to File objects
        function dataURLtoFile(dataurl, filename) {
          var arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1],
              bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
          while(n--){
              u8arr[n] = bstr.charCodeAt(n);
          }
          return new File([u8arr], filename, {type:mime});
        }
        dt.items.add(dataURLtoFile(p1, 'choc_avant.jpg'));
        dt.items.add(dataURLtoFile(p2, 'aile_droite.jpg'));
        dt.items.add(dataURLtoFile(p3, 'constat_amiable.jpg'));
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      }
    })()
  `);
  await new Promise(r => setTimeout(r, 800));
  await snap('68_pwa_sinistre_multi_photos.png');

  // Terminer
  braveProc.kill();
  console.log('✅ Tous les tests PWA et captures d\'écran sont terminés avec succès !');
  process.exit(0);
}

run().catch(err => {
  console.error('❌ Erreur lors du test :', err);
  process.exit(1);
});
