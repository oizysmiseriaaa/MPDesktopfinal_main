"use client";

import { jsPDF } from "jspdf";

const imageData = async (source: string) => {
  const normalized = source.startsWith("/")
    ? new URL(
        source,
        typeof window !== "undefined"
          ? window.location.href
          : "http://localhost",
      ).toString()
    : source;

  const response = await fetch(normalized);
  if (!response.ok) throw new Error(`Unable to load ${source}`);
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
};

// The scanned representative signature is a visual enhancement, not a
// requirement for creating the authorization form. Releases may not include
// that optional local asset, so never fail the whole document in that case.
const optionalImageData = async (source: string) => {
  try {
    return await imageData(source);
  } catch {
    return null;
  }
};

const safeName = (value: string) =>
  value
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "guest";

export const normalizeGuestAuthorizationSource = (
  booking: any,
  unit?: any,
  options: { issuedOn?: string | Date } = {},
) => {
  const guestName =
    `${booking?.guestFirstName || ""} ${booking?.guestLastName || ""}`.trim() ||
    booking?.guestName ||
    booking?.name ||
    "Guest";

  const issued = options.issuedOn ? new Date(options.issuedOn) : new Date();
  const checkin = toInputDate(booking?.checkinDate || booking?.arrivalDate);
  const checkout = toInputDate(booking?.checkoutDate || booking?.departureDate);

  return {
    id: String(booking?.id || booking?.bookingId || ""),
    guestName,
    guestFirstName: booking?.guestFirstName || guestName.split(" ")[0] || "",
    guestLastName:
      booking?.guestLastName || guestName.split(" ").slice(1).join(" ") || "",
    tower:
      booking?.tower ||
      booking?.towerName ||
      unit?.tower ||
      unit?.towerName ||
      "",
    unitName: getBookingUnitName(booking, unit),
    unitId: String(booking?.unitId || unit?.id || ""),
    checkinDate: checkin,
    checkoutDate: checkout,
    issuedOn: issued.toISOString().slice(0, 10),
    createdAt: booking?.createdAt || new Date().toISOString(),
    updatedAt: booking?.updatedAt || new Date().toISOString(),
  };
};

export const buildGuestAuthorizationFileName = ({
  booking,
  guestName,
  issuedOn,
}: {
  booking?: any;
  guestName?: string;
  issuedOn?: string | Date;
}) => {
  const baseGuest = safeName(guestName || getBookingGuestName(booking || {}));
  const bookingIdentifier =
    String(booking?.id || booking?.bookingId || "").trim() ||
    String(booking?.bookingNumber || booking?.bookingNo || "").trim();
  const issued = issuedOn ? new Date(issuedOn).toISOString().slice(0, 10) : "";
  const prefix = bookingIdentifier
    ? `Guest-Authorization-${bookingIdentifier}`
    : "Guest-Authorization";
  return issued
    ? `${prefix}-${baseGuest}-${issued}.pdf`
    : `${prefix}-${baseGuest}.pdf`;
};

const toInputDate = (value?: string | Date) => {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString().split("T")[0];
  return String(value).split("T")[0];
};

const toMonthDayYear = (value?: string | Date) => {
  if (!value) return { day: "", month: "", year: "" };
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    const parts = String(value).split("-");
    if (parts.length === 3) {
      return {
        day: parts[2] || "",
        month: new Date(
          `${parts[0]}-${parts[1]}-01T00:00:00`,
        ).toLocaleDateString("en-US", { month: "long" }),
        year: parts[0] || "",
      };
    }
    return { day: "", month: "", year: "" };
  }

  return {
    day: String(date.getDate()),
    month: date.toLocaleDateString("en-US", { month: "long" }),
    year: String(date.getFullYear()),
  };
};

const ordinal = (value: number) => {
  const remainder = value % 100;
  if (remainder >= 11 && remainder <= 13) return `${value}th`;
  switch (value % 10) {
    case 1:
      return `${value}st`;
    case 2:
      return `${value}nd`;
    case 3:
      return `${value}rd`;
    default:
      return `${value}th`;
  }
};

const getBookingTower = (booking: any, unit: any) =>
  booking?.tower || booking?.towerName || unit?.tower || unit?.towerName || "";

const getBookingUnitName = (booking: any, unit: any) =>
  booking?.unitName ||
  booking?.unitNumber ||
  unit?.name ||
  unit?.unitNumber ||
  "";

const getBookingGuestName = (booking: any) =>
  `${booking?.guestFirstName || ""} ${booking?.guestLastName || ""}`.trim() ||
  booking?.guestName ||
  booking?.name ||
  "Guest";

const getBookingDateRange = (booking: any) => {
  const checkin = toInputDate(booking?.checkinDate || booking?.arrivalDate);
  const checkout = toInputDate(booking?.checkoutDate || booking?.departureDate);
  return { checkin, checkout };
};

const wrapText = (pdf: jsPDF, text: string, width: number) =>
  pdf.splitTextToSize(text, width);

const drawParagraphBlock = ({
  pdf,
  text,
  x,
  y,
  maxWidth,
  lineHeight,
  fontSize,
  fontStyle = "normal",
  fontName = "helvetica",
  color = [0, 0, 0],
}: {
  pdf: jsPDF;
  text: string;
  x: number;
  y: number;
  maxWidth: number;
  lineHeight: number;
  fontSize: number;
  fontStyle?: "normal" | "bold" | "italic";
  fontName?: string;
  color?: [number, number, number];
}) => {
  pdf.setFont(fontName, fontStyle);
  pdf.setFontSize(fontSize);
  pdf.setTextColor(color[0], color[1], color[2]);
  const lines = wrapText(pdf, text, maxWidth);
  const arr = Array.isArray(lines) ? lines : [lines];
  pdf.text(arr, x, y);
  return { lines: arr, height: arr.length * lineHeight };
};

const drawMixedWeightedParagraph = ({
  pdf,
  runs,
  x,
  y,
  maxWidth,
  lineHeight,
  fontSize,
  color = [0, 0, 0],
}: {
  pdf: jsPDF;
  runs: Array<{ text: string; bold?: boolean }>;
  x: number;
  y: number;
  maxWidth: number;
  lineHeight: number;
  fontSize: number;
  color?: [number, number, number];
}) => {
  const lines: Array<Array<{ text: string; bold: boolean; width: number }>> =
    [];
  let currentLine: Array<{ text: string; bold: boolean; width: number }> = [];
  let currentWidth = 0;

  for (const run of runs) {
    pdf.setFont("helvetica", run.bold ? "bold" : "normal");
    pdf.setFontSize(fontSize);
    const width = pdf.getTextWidth(run.text);

    if (currentLine.length > 0 && currentWidth + width > maxWidth) {
      lines.push(currentLine);
      currentLine = [];
      currentWidth = 0;
    }

    currentLine.push({ text: run.text, bold: Boolean(run.bold), width });
    currentWidth += width;
  }

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  let maxLineCount = 0;
  for (const line of lines) {
    const lineHeightThisLine = line.length ? lineHeight : 0;
    maxLineCount = Math.max(maxLineCount, lineHeightThisLine);
  }

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    let cursorX = x;
    for (const run of line) {
      pdf.setFont("helvetica", run.bold ? "bold" : "normal");
      pdf.setFontSize(fontSize);
      pdf.setTextColor(color[0], color[1], color[2]);
      pdf.text(run.text, cursorX, y + index * lineHeight);
      cursorX += run.width;
    }
  }

  return { height: Math.max(lines.length * lineHeight, lineHeight), lines };
};

const getGuestTableRows = (booking: any, guestName: string) => {
  const rawGuestNames = Array.isArray(booking?.guestNames)
    ? booking.guestNames
    : Array.isArray(booking?.guests)
      ? booking.guests.map((guest: any) =>
          typeof guest === "string"
            ? guest
            : `${guest?.guestFirstName || ""} ${guest?.guestLastName || ""}`.trim() ||
              guest?.name ||
              guest?.guestName ||
              "Guest",
        )
      : [];

  const names =
    rawGuestNames.length > 0 ? rawGuestNames : [guestName || "Guest"];

  const unitName =
    booking?.unitName ||
    booking?.unitNumber ||
    booking?.unit ||
    "Authorized Unit";

  return names.map((name: any) => ({
    name: String(name || "Guest").trim() || "Guest",
    unit: String(unitName || "Authorized Unit").trim() || "Authorized Unit",
    notes: "Guest",
  }));
};

const formatAuthorizationDate = (value?: string | Date) => {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

const formatAuthorizationDateRange = (
  checkin?: string | Date,
  checkout?: string | Date,
) => {
  const start = checkin ? new Date(String(checkin)) : null;
  const end = checkout ? new Date(String(checkout)) : null;
  if (!start || Number.isNaN(start.getTime())) return "";
  const startText = formatAuthorizationDate(start);
  if (!end || Number.isNaN(end.getTime())) return startText;
  const endText = formatAuthorizationDate(end);
  return `${startText.replace(/,?\s*\d{4}$/, "")}${endText.includes(startText.split(", ")[1] || "") ? "" : ""}`;
};

const drawGuestTable = ({
  pdf,
  x,
  y,
  width,
  rows,
}: {
  pdf: jsPDF;
  x: number;
  y: number;
  width: number;
  rows: Array<{ name: string; notes: string; signature?: string }>;
}) => {
  const headerHeight = 14;
  const rowHeight = 12;
  const visibleRows = Math.max(rows.length, 3);
  const totalHeight = headerHeight + rowHeight * visibleRows;
  const colWidths = [width * 0.28, width * 0.24, width * 0.25, width * 0.23];
  const colPositions = [x, x + colWidths[0], x + colWidths[0] + colWidths[1]];
  colPositions.push(x + colWidths[0] + colWidths[1] + colWidths[2]);

  pdf.setDrawColor(90, 90, 90);
  pdf.setFillColor(255, 255, 255);
  pdf.rect(x, y, width, totalHeight, "S");
  pdf.rect(x, y, width, headerHeight, "F");

  pdf.line(x, y + headerHeight, x + width, y + headerHeight);
  colPositions.slice(1).forEach((position) =>
    pdf.line(position, y, position, y + totalHeight),
  );

  pdf.setTextColor(0, 0, 0);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.2);
  pdf.text("Name of Guest(s)", x + 2, y + 8);
  pdf.text("Signature", colPositions[1] + 2, y + 8);
  pdf.text(["Proof of", "Identification"], colPositions[2] + 2, y + 6);
  pdf.text(["Relationship with", "Unit Owner"], colPositions[3] + 2, y + 6);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.4);
  Array.from({ length: visibleRows }).forEach((_, index) => {
    const row = rows[index] || { name: "", notes: "", signature: "" };
    const rowY = y + headerHeight + index * rowHeight + 7.5;
    const nameLines = wrapText(pdf, row.name || "", colWidths[0] - 4);
    const nameLine = Array.isArray(nameLines) ? nameLines[0] : nameLines;

    pdf.text(String(nameLine || ""), x + 2, rowY);
    pdf.text("", colPositions[1] + 2, rowY);
    pdf.text("", colPositions[2] + 2, rowY);
    pdf.text(String(row.notes || ""), colPositions[3] + 2, rowY);
    pdf.line(
      x,
      y + headerHeight + (index + 1) * rowHeight,
      x + width,
      y + headerHeight + (index + 1) * rowHeight,
    );
  });

  return totalHeight;
};

const drawPolicySection = ({
  pdf,
  title,
  rules,
  x,
  y,
  width,
  pageHeight,
  bottomMargin,
  topMargin,
}: {
  pdf: jsPDF;
  title: string;
  rules: string[];
  x: number;
  y: number;
  width: number;
  pageHeight: number;
  bottomMargin: number;
  topMargin: number;
}) => {
  let currentY = y;
  const drawHeading = (continued = false) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10.5);
    pdf.setTextColor(0, 0, 0);
    pdf.text(continued ? `${title} (continued)` : title, x, currentY);
    pdf.setDrawColor(18, 64, 106);
    pdf.line(x, currentY + 1.5, x + width, currentY + 1.5);
    currentY += 7;
  };

  if (currentY + 8 > pageHeight - bottomMargin) {
    pdf.addPage();
    currentY = topMargin;
  }
  drawHeading();
  for (const rule of rules) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.2);
    const wrapped = wrapText(pdf, rule, width - 5);
    const lines = Array.isArray(wrapped) ? wrapped : [wrapped];
    const lineHeight = 3.8;
    const neededHeight = Math.max(lines.length, 1) * lineHeight + 1.5;
    if (currentY + neededHeight > pageHeight - bottomMargin) {
      pdf.addPage();
      currentY = topMargin;
      drawHeading(true);
    }
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.2);
    pdf.text(lines, x + 3, currentY);
    currentY += neededHeight;
  }
  return currentY;
};

const drawDateAndSignatureSection = async ({
  pdf,
  x,
  y,
  width,
  dateParts,
  signatureImage,
  signerName,
}: {
  pdf: jsPDF;
  x: number;
  y: number;
  width: number;
  dateParts: { day: string; month: string; year: string };
  signatureImage: string | null;
  signerName?: string;
}) => {
  const blockHeight = 58;
  const sigBox = {
    x: x + width * 0.56,
    y: y + 6,
    width: width * 0.38,
    height: blockHeight,
  };

  const dayText = `${ordinal(Number(dateParts.day || 1))}`;
  const monthText = dateParts.month || "__________";
  const yearText = dateParts.year ? String(dateParts.year).slice(-2) : "__";
  const dateText = `${dayText} day of ${monthText}, 20${yearText}`;

  pdf.setTextColor(0, 0, 0);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10.2);
  pdf.text(`Given this ${dateText}`, x, y + 12);

  if (signatureImage) {
    const signatureImageWidth = Math.min(sigBox.width * 0.75, 66);
    const signatureImageHeight = 20;
    const imageX = sigBox.x + (sigBox.width - signatureImageWidth) / 2;
    const imageY = sigBox.y + 8;

    // Do not let an invalid optional local signature block the PDF. This can
    // happen if an older release returns a fallback page for a missing asset.
    try {
      pdf.addImage(
        signatureImage,
        "PNG",
        imageX,
        imageY,
        signatureImageWidth,
        signatureImageHeight,
      );
    } catch {
      // The printed representative name and signature line remain in place.
    }
  }

  const nameText = (signerName || "REY ARJAY ROJO PATIAG").toUpperCase();
  const nameWidth = pdf.getTextWidth(nameText);
  const lineLeft = sigBox.x + (sigBox.width - nameWidth) / 2 - 10;
  const lineRight = sigBox.x + (sigBox.width + nameWidth) / 2 + 10;

  pdf.setDrawColor(90, 90, 90);
  pdf.line(lineLeft, sigBox.y + 33, lineRight, sigBox.y + 33);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12.1);
  pdf.text(nameText, sigBox.x + sigBox.width / 2, sigBox.y + 43, {
    align: "center",
  });

  pdf.setTextColor(0, 0, 0);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.8);
  pdf.text(
    "Unit owner or Authorized Representative",
    sigBox.x + sigBox.width / 2,
    sigBox.y + 50,
    {
      align: "center",
    },
  );
  pdf.text("(with SPA)", sigBox.x + sigBox.width / 2, sigBox.y + 56, {
    align: "center",
  });

  return blockHeight;
};

export async function createGuestAuthorizationPdf({
  booking,
  unit,
  issuedOn,
  source,
}: {
  booking: any;
  unit?: any;
  issuedOn?: string | Date;
  source?: ReturnType<typeof normalizeGuestAuthorizationSource>;
}) {
  if (!booking) {
    throw new Error(
      "A booking is required to generate the guest authorization form.",
    );
  }

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageWidth = 210;
  const pageHeight = 297;
  const MARGIN = 25.4;
  const left = MARGIN;
  const bodyFont = "helvetica";
  const boldFont = "helvetica";
  const pageContentWidth = pageWidth - MARGIN * 2;

  const editableSource =
    source || normalizeGuestAuthorizationSource(booking, unit, { issuedOn });
  const guestName = editableSource.guestName;
  const checkin = editableSource.checkinDate;
  const checkout = editableSource.checkoutDate;
  const guestRows = getGuestTableRows(booking, guestName);
  const issued = new Date(editableSource.issuedOn || issuedOn || new Date());
  const dateParts = toMonthDayYear(issued);

  const shoreLogo = await imageData("/shore.png");
  const signatureImage = await optionalImageData("/rep_sig.png");
  const signerName = booking?.ownerName || "REY ARJAY ROJO PATIAG";

  const PAGE_MARGIN_X = MARGIN;
  const PAGE_MARGIN_TOP = MARGIN;
  const BOTTOM_MARGIN = MARGIN;
  const SECTION_SPACING = 5;

  let currentY = PAGE_MARGIN_TOP;

  pdf.addImage(shoreLogo, "PNG", 25.4, 16, 54, 16);
  currentY += 22;

  pdf.setFillColor(18, 64, 106);
  pdf.roundedRect(MARGIN, currentY + 4, pageContentWidth, 10, 1.8, 1.8, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont(boldFont, "bold");
  pdf.setFontSize(12.5);
  pdf.text("GUEST AUTHORIZATION FORM", pageWidth / 2, currentY + 9.8, {
    align: "center",
  });
  currentY += 16 + SECTION_SPACING;

  const unitName = editableSource.unitName || "__________";
  const stayStart = formatAuthorizationDate(checkin) || "__________";
  const stayEnd = formatAuthorizationDate(checkout) || "__________";
  const authorizationText = `This is to authorize the following guest(s) to occupy and use my unit located at Tower Unit ${unitName} for the period covering from ${stayStart} to ${stayEnd}.`;
  const authorizationBlock = drawParagraphBlock({
    pdf,
    text: authorizationText,
    x: left,
    y: currentY + 3,
    maxWidth: pageContentWidth,
    lineHeight: 5.5,
    fontSize: 12,
    color: [0, 0, 0],
  });
  currentY += authorizationBlock.height + 6;

  const checkInText = `Check-in: ${formatAuthorizationDate(checkin) || "__________"}`;
  const checkOutText = `Check-out: ${formatAuthorizationDate(checkout) || "__________"}`;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11.5);
  pdf.text(checkInText, left, currentY + 4);
  currentY += 6;
  pdf.text(checkOutText, left, currentY + 4);
  currentY += 10;

  const guestTableX = MARGIN + 3;
  const guestTableWidth = pageContentWidth - 6;
  const guestTableHeight = drawGuestTable({
    pdf,
    x: guestTableX,
    y: currentY + 2,
    width: guestTableWidth,
    rows: guestRows,
  });
  currentY += guestTableHeight + 6;

  const certificationText =
    "This is to certify that I have oriented my guest(s) on the existing house rules and regulations of the Condominium Corporation (including some of the most applicable house rules itemized below) and that any violations that will be committed by my guest(s) will be my liability to the Condominium Corporation.";
  const certificationBlock = drawParagraphBlock({
    pdf,
    text: certificationText,
    x: left,
    y: currentY + 2,
    maxWidth: pageContentWidth,
    lineHeight: 5.4,
    fontSize: 11,
    color: [0, 0, 0],
  });
  currentY += certificationBlock.height + 8;

  const signatureSectionHeight = await drawDateAndSignatureSection({
    pdf,
    x: left,
    y: currentY + 4,
    width: pageContentWidth,
    dateParts,
    signatureImage,
    signerName,
  });
  currentY += signatureSectionHeight + 4;

  const houseRules = [
    "1. Unit owners, tenants and/or their guests are not allowed to house or keep pets of any kind in the project, even on temporary basis.",
    "2. Except for designated smoking areas, smoking is strictly prohibited within the project.",
    "3. Swimming pool may be used by the authorized guest(s) provided they pay the corresponding fees (Php 150.00 for REGULAR days and Php 300.00 for HOLIDAYS). Posted swimming pool rules and regulations shall be strictly followed by all authorized guests.",
    "4. Usage of other amenities is subject to applicable fees, except for those that are for exclusive use of registered unit owners/ residents (e.g., gym, student lounge).",
    "5. Parking accommodation will not be provided to the guests by the Condominium Corporation.",
  ];
  currentY = drawPolicySection({
    pdf,
    title: "HOUSE RULES AND REGULATIONS:",
    rules: houseRules,
    x: left,
    y: currentY + SECTION_SPACING,
    width: pageContentWidth,
    pageHeight,
    bottomMargin: BOTTOM_MARGIN,
    topMargin: PAGE_MARGIN_TOP,
  });

  const guestHandlingRules = [
    "1. The Guest Authorization Form (GAF) should be filled out by the unit owner or authorized representative, issued with a Special Power of Attorney (SPA).",
    "2. The GAF should be submitted at least one (1) day prior to the arrival of guest.",
    "3. At least one (1) valid proof of identification (Copy of the passport for foreigners) of the guest/s should be presented and used as an attachment for the GAF.",
    "4. The guest shall not be allowed to move in unless the GAF is submitted and acknowledged by the Property Manager.",
    "5. The unit owner / authorized representative is responsible for the welfare of the guest/s during the duration of the stay inside the unit.",
    "6. For security and safety purposes, guests will go through bag check procedures upon arrival at the project.",
    '7. For safety and security purposes, the residential units shall not be used as an office, recruitment agency, teaching facility of any sort, shop, manufacturing facility, boarding house, dormitory, transient or other "bed space type" establishment.',
    "8. All unit owners, tenants, and/or residents of the building, guest, building personnel, contractors and service providers are REQUIRED to follow and comply with the governing House Rules and Regulations to avoid property and personal risk as well as inconvenience as a consequence of violation/s of the provisions of the House Rules.",
  ];
  drawPolicySection({
    pdf,
    title: "GUEST HANDLING POLICY AND PROCEDURE:",
    rules: guestHandlingRules,
    x: left,
    y: currentY + SECTION_SPACING,
    width: pageContentWidth,
    pageHeight,
    bottomMargin: BOTTOM_MARGIN,
    topMargin: PAGE_MARGIN_TOP,
  });

  return {
    bytes: new Uint8Array(pdf.output("arraybuffer")),
    fileName: buildGuestAuthorizationFileName({
      booking,
      guestName,
      issuedOn: editableSource.issuedOn,
    }),
    source: editableSource,
  };
}

export default createGuestAuthorizationPdf;
