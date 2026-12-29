function fitReceiptToViewport() {
    const shell = document.getElementById("receiptPreviewShell");
    const sizer = document.getElementById("receiptSizer");
    const stage = document.getElementById("receiptScaleStage");
    const receipt = document.querySelector(".fee-receipt");

    if (!shell || !sizer || !stage || !receipt) return;

    sizer.style.width = "";
    sizer.style.height = "";
    stage.style.position = "";
    stage.style.top = "";
    stage.style.left = "";
    stage.style.transform = "";

    const shellStyles = window.getComputedStyle(shell);
    const horizontalPadding =
        parseFloat(shellStyles.paddingLeft || "0") +
        parseFloat(shellStyles.paddingRight || "0");
    const availableWidth = Math.max(240, shell.clientWidth - horizontalPadding);

    const receiptWidth = receipt.offsetWidth;
    const receiptHeight = receipt.offsetHeight;

    if (receiptWidth > 0 && availableWidth < receiptWidth) {
        const scale = availableWidth / receiptWidth;
        sizer.style.width = `${Math.floor(receiptWidth * scale)}px`;
        sizer.style.height = `${Math.ceil(receiptHeight * scale)}px`;
        stage.style.position = "absolute";
        stage.style.top = "0";
        stage.style.left = "0";
        stage.style.transform = `scale(${scale})`;
    } else {
        sizer.style.width = `${receiptWidth}px`;
        sizer.style.height = `${receiptHeight}px`;
    }
}

document.addEventListener("DOMContentLoaded", fitReceiptToViewport);
window.addEventListener("resize", fitReceiptToViewport);

async function downloadFeeReceipt() {
    const shell = document.getElementById("receiptPreviewShell");
    const sizer = document.getElementById("receiptSizer");
    const stage = document.getElementById("receiptScaleStage");
    const receipt = document.querySelector(".fee-receipt");
    const downloadBtn = document.getElementById("downloadReceiptBtn");

    if (!receipt) return;

    const originalLabel = downloadBtn ? downloadBtn.innerHTML : "";
    if (downloadBtn) {
        downloadBtn.disabled = true;
        downloadBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i> Generating PDF...';
    }

    if (sizer) {
        sizer.style.width = "";
        sizer.style.height = "";
    }
    if (stage) {
        stage.style.position = "";
        stage.style.top = "";
        stage.style.left = "";
        stage.style.transform = "";
    }
    if (shell) {
        shell.classList.add("pdf-exporting");
    }

    const invoiceNo = receipt.getAttribute("data-invoice-no") || "Receipt";

    const options = {
        margin: 0,
        filename: `Friends-English-Academy-Invoice-${invoiceNo}.pdf`,

        image: {
            type: "jpeg",
            quality: 1
        },

        html2canvas: {
            scale: 3,
            useCORS: true,
            backgroundColor: "#ffffff",
            scrollX: 0,
            scrollY: 0,
            onclone: function (clonedDoc) {
                const container = clonedDoc.querySelector(".html2pdf__container");
                if (container) {
                    container.style.margin = "0";
                    container.style.left = "0";
                    container.style.right = "auto";
                }
                clonedDoc.querySelectorAll(".fee-receipt").forEach((el) => {
                    el.style.margin = "0";
                    el.style.boxShadow = "none";
                });
            }
        },

        jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "portrait"
        },

        pagebreak: {
            mode: ["avoid-all", "css"]
        }
    };

    try {
        const worker = html2pdf().set(options).from(receipt);
        await worker.toContainer();
        if (worker.prop && worker.prop.container) {
            worker.prop.container.style.margin = "0";
            worker.prop.container.style.left = "0";
            worker.prop.container.style.right = "auto";
        }
        await worker.save();
    } catch (err) {
        console.error("Fee receipt PDF download failed:", err);
        alert("Could not generate Fee Receipt PDF. Please try again.");
    } finally {
        if (shell) {
            shell.classList.remove("pdf-exporting");
        }
        fitReceiptToViewport();
        if (downloadBtn) {
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = originalLabel;
        }
    }
}
