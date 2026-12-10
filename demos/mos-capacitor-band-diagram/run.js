const status = document.getElementById('status');

async function start() {
  try {
    const python = await loadPyodide();
    const source = await fetch('./mos_band_diagram.py', {credentials: 'omit'});
    if (!source.ok) throw new Error(`Python source unavailable (${source.status}).`);
    await python.loadPackage(['numpy', 'matplotlib', 'scipy']);
    await python.runPythonAsync(await source.text());
    status.hidden = true;
  } catch (error) {
    const sourceLink = document.createElement('a');
    sourceLink.href = './mos_band_diagram.py';
    sourceLink.textContent = 'Download the submitted Python file';
    sourceLink.download = '';
    status.replaceChildren('The Python demo could not load. ', sourceLink, '.');
    console.error(error);
  }
}

start();
