import { removeBackground } from "https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.6.0/+esm";

const imageInput = document.querySelector("#imageInput");
const removeButton = document.querySelector("#removeButton");
const downloadButton = document.querySelector("#downloadButton");
const originalPreview = document.querySelector("#originalPreview");
const resultPreview = document.querySelector("#resultPreview");
const originalPlaceholder = document.querySelector("#originalPlaceholder");
const resultPlaceholder = document.querySelector("#resultPlaceholder");
const toolStatus = document.querySelector("#toolStatus");
const garmentSelect = document.querySelector("#garmentSelect");
const printSizeSelect = document.querySelector("#printSizeSelect");
const quantityInput = document.querySelector("#quantityInput");
const deliverySelect = document.querySelector("#deliverySelect");
const quoteTotal = document.querySelector("#quoteTotal");
const quoteBreakdown = document.querySelector("#quoteBreakdown");
const quoteWhatsapp = document.querySelector("#quoteWhatsapp");

let selectedFile = null;
let originalUrl = null;
let resultUrl = null;

const whatsappNumber = "5491112345678";
const priceTable = {
  remera: { label: "Remera", base: 8500 },
  hoodie: { label: "Hoodie", base: 18500 },
  buzo: { label: "Buzo", base: 15500 },
  tote: { label: "Tote bag", base: 7000 }
};
const printPrices = {
  pequeno: { label: "pequena", value: 1800 },
  mediano: { label: "mediana", value: 3000 },
  grande: { label: "grande", value: 4500 }
};

const setStatus = (message, isError = false) => {
  toolStatus.textContent = message;
  toolStatus.classList.toggle("error", isError);
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0
  }).format(value);

const updateQuote = () => {
  const garment = priceTable[garmentSelect.value];
  const printSize = printPrices[printSizeSelect.value];
  const quantity = Math.max(1, Number(quantityInput.value) || 1);
  const isUrgent = deliverySelect.value === "urgente";
  const unitPrice = garment.base + printSize.value;
  const urgencyFee = isUrgent ? Math.round(unitPrice * quantity * 0.18) : 0;
  const subtotal = unitPrice * quantity;
  const total = subtotal + urgencyFee;

  quoteTotal.textContent = formatCurrency(total);
  quoteBreakdown.textContent = `${quantity} ${quantity === 1 ? "unidad" : "unidades"} de ${garment.label.toLowerCase()} con estampa ${printSize.label}${isUrgent ? ", entrega urgente" : ""}.`;

  const message = [
    "Hola, quiero consultar por un pedido de estampas.",
    `Prenda: ${garment.label}`,
    `Tamano de estampa: ${printSize.label}`,
    `Cantidad: ${quantity}`,
    `Entrega: ${isUrgent ? "urgente" : "normal"}`,
    `Estimado web: ${formatCurrency(total)}`
  ].join("\n");

  quoteWhatsapp.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
};

const clearResult = () => {
  if (resultUrl) {
    URL.revokeObjectURL(resultUrl);
  }

  resultUrl = null;
  resultPreview.removeAttribute("src");
  resultPreview.alt = "";
  resultPlaceholder.hidden = false;
  downloadButton.removeAttribute("href");
  downloadButton.classList.add("disabled");
};

const setLoading = (isLoading) => {
  removeButton.disabled = isLoading || !selectedFile;
  removeButton.innerHTML = isLoading
    ? '<i data-lucide="loader-circle" aria-hidden="true"></i> Procesando'
    : '<i data-lucide="scissors" aria-hidden="true"></i> Quitar fondo';
  lucide.createIcons();
};

imageInput.addEventListener("change", () => {
  const [file] = imageInput.files;
  if (!file) return;

  selectedFile = file;

  if (originalUrl) {
    URL.revokeObjectURL(originalUrl);
  }

  clearResult();
  originalUrl = URL.createObjectURL(file);
  originalPreview.src = originalUrl;
  originalPreview.alt = `Vista previa de ${file.name}`;
  originalPlaceholder.hidden = true;
  removeButton.disabled = false;
  setStatus("Imagen cargada. Lista para quitar el fondo.");
});

[garmentSelect, printSizeSelect, quantityInput, deliverySelect].forEach((control) => {
  control.addEventListener("input", updateQuote);
  control.addEventListener("change", updateQuote);
});

removeButton.addEventListener("click", async () => {
  if (!selectedFile) return;

  setLoading(true);
  clearResult();
  setStatus("Preparando el PNG transparente. La primera vez puede tardar mientras se descarga el modelo.");

  try {
    const pngBlob = await removeBackground(selectedFile, {
      model: "small",
      output: {
        format: "image/png",
        quality: 0.95
      },
      progress: (_key, current, total) => {
        if (!total) return;
        const percent = Math.round((current / total) * 100);
        setStatus(percent < 100 ? `Descargando recursos de IA: ${percent}%` : "Procesando la imagen...");
      }
    });

    resultUrl = URL.createObjectURL(pngBlob);
    resultPreview.src = resultUrl;
    resultPreview.alt = "Imagen sin fondo en formato PNG";
    resultPlaceholder.hidden = true;
    downloadButton.href = resultUrl;
    downloadButton.classList.remove("disabled");
    setStatus("Listo. Descarga tu PNG transparente para imprimir.");
  } catch (error) {
    console.error(error);
    setStatus(
      `No se pudo quitar el fondo. ${error?.message || "Revisa la conexion e intenta otra vez."}`,
      true
    );
  } finally {
    setLoading(false);
  }
});

updateQuote();
lucide.createIcons();
