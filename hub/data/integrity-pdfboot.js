/* Loads the vendored pdf.js as a module (no eval, no inline code) and hands it to the self-check section. */
import * as pdfjs from '../vendor-integrity/pdf.min.js';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor-integrity/pdf.worker.min.js', import.meta.url).href;
window.HubPdfjs = pdfjs;
