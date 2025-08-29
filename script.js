const input = document.getElementById("pdfInput");
const preview = document.getElementById("preview");
const downloadBtn = document.getElementById("downloadPDF");

let pdfDoc = null;
let pageImages = [];

// Cargar PDF
input.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const fileReader = new FileReader();
  fileReader.onload = async function () {
    const typedarray = new Uint8Array(this.result);

    const pdf = await pdfjsLib.getDocument(typedarray).promise;
    pdfDoc = pdf;

    preview.innerHTML = "";
    pageImages = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1 });

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({ canvasContext: context, viewport }).promise;

      const img = document.createElement("img");
      img.src = canvas.toDataURL();
      img.draggable = true;

      const div = document.createElement("div");
      div.classList.add("page");
      div.appendChild(img);

      // Drag & Drop
      div.addEventListener("dragstart", (ev) => {
        ev.dataTransfer.setData("text/plain", i - 1);
      });

      div.addEventListener("dragover", (ev) => {
        ev.preventDefault();
      });

      div.addEventListener("drop", (ev) => {
        ev.preventDefault();
        const fromIndex = ev.dataTransfer.getData("text/plain");
        const toIndex = [...preview.children].indexOf(div);

        const moved = pageImages.splice(fromIndex, 1)[0];
        pageImages.splice(toIndex, 0, moved);

        renderPreview();
      });

      preview.appendChild(div);
      pageImages.push(canvas);
    }
  };

  fileReader.readAsArrayBuffer(file);
});

// Renderizar preview en orden
function renderPreview() {
  preview.innerHTML = "";
  pageImages.forEach((canvas) => {
    const img = document.createElement("img");
    img.src = canvas.toDataURL();

    const div = document.createElement("div");
    div.classList.add("page");
    div.appendChild(img);

    preview.appendChild(div);
  });
}

// Descargar PDF organizado
downloadBtn.addEventListener("click", async () => {
  if (!pageImages.length) return;

  const { PDFDocument } = PDFLib;
  const newPdf = await PDFDocument.create();
  const originalPdfBytes = await pdfDoc.getData();

  const originalPdf = await PDFDocument.load(originalPdfBytes);

  for (let i = 0; i < pageImages.length; i++) {
    const page = await newPdf.copyPages(originalPdf, [i]);
    newPdf.addPage(page[0]);
  }

  const pdfBytes = await newPdf.save();
  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "PDF_Organizado.pdf";
  a.click();
});
