const fileInput = document.getElementById("fileInput");
const pdfPreview = document.getElementById("pdfPreview");
const downloadBtn = document.getElementById("downloadBtn");

let pdfDoc = null;
let pageOrder = [];

// Cargar PDF
fileInput.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const fileReader = new FileReader();
  fileReader.onload = async function () {
    const typedarray = new Uint8Array(this.result);

    // Cargar el PDF con pdf.js
    const loadingTask = pdfjsLib.getDocument(typedarray);
    pdfDoc = await loadingTask.promise;

    pdfPreview.innerHTML = "";
    pageOrder = [];

    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const viewport = page.getViewport({ scale: 0.4 });

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({ canvasContext: context, viewport: viewport }).promise;

      const pageDiv = document.createElement("div");
      pageDiv.className = "page";
      pageDiv.setAttribute("draggable", true);
      pageDiv.dataset.pageNumber = i;
      pageDiv.appendChild(canvas);

      pdfPreview.appendChild(pageDiv);
      pageOrder.push(i);
    }

    enableDragAndDrop();
  };

  fileReader.readAsArrayBuffer(file);
});

// Habilitar drag & drop
function enableDragAndDrop() {
  const draggables = document.querySelectorAll(".page");
  const container = pdfPreview;

  draggables.forEach((draggable) => {
    draggable.addEventListener("dragstart", () => {
      draggable.classList.add("dragging");
    });

    draggable.addEventListener("dragend", () => {
      draggable.classList.remove("dragging");
      updatePageOrder();
    });
  });

  container.addEventListener("dragover", (e) => {
    e.preventDefault();
    const dragging = document.querySelector(".dragging");
    const afterElement = getDragAfterElement(container, e.clientX, e.clientY);
    if (afterElement == null) {
      container.appendChild(dragging);
    } else {
      container.insertBefore(dragging, afterElement);
    }
  });
}

function getDragAfterElement(container, x, y) {
  const draggableElements = [
    ...container.querySelectorAll(".page:not(.dragging)")
  ];

  return draggableElements.reduce(
    (closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closest.offset) {
        return { offset: offset, element: child };
      } else {
        return closest;
      }
    },
    { offset: Number.NEGATIVE_INFINITY }
  ).element;
}

function updatePageOrder() {
  pageOrder = Array.from(pdfPreview.querySelectorAll(".page")).map(
    (p) => parseInt(p.dataset.pageNumber)
  );
  console.log("Nuevo orden:", pageOrder);
}

// Descargar PDF reorganizado
downloadBtn.addEventListener("click", async () => {
  if (!pdfDoc) return;

  const pdfBytes = await fileInput.files[0].arrayBuffer();
  const originalPdf = await PDFLib.PDFDocument.load(pdfBytes);
  const newPdf = await PDFLib.PDFDocument.create();

  for (let pageNum of pageOrder) {
    const [copiedPage] = await newPdf.copyPages(originalPdf, [pageNum - 1]);
    newPdf.addPage(copiedPage);
  }

  const newPdfBytes = await newPdf.save();
  const blob = new Blob([newPdfBytes], { type: "application/pdf" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "PDF-reordenado.pdf";
  link.click();
});
