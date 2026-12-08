"""Module 4: ReportLab PDF Environmental Report Generator."""

from datetime import datetime, timezone
from io import BytesIO
from typing import Iterable

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from backend.models.entities import Hotspot, PollutionReport, Recommendation, WaterReading


def _styled_table(data: list[list[str]], col_widths: list[float]) -> Table:
    table = Table(data, colWidths=col_widths, repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f4c81")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    return table


def generate_environmental_pdf(
    reports: Iterable[PollutionReport],
    hotspots: Iterable[Hotspot],
    readings: Iterable[WaterReading],
    recommendations: Iterable[Recommendation],
    location_filter: str | None = None,
) -> bytes:
    """Build a downloadable PDF environmental intelligence report for Narmada River."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=1.6 * cm,
        leftMargin=1.6 * cm,
        topMargin=1.6 * cm,
        bottomMargin=1.6 * cm,
        title="Project Narmada - RiverSentry AI Environmental Report",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "RiverTitle",
        parent=styles["Title"],
        fontSize=18,
        textColor=colors.HexColor("#0f4c81"),
        spaceAfter=6,
    )
    heading_style = ParagraphStyle(
        "RiverHeading",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=colors.HexColor("#0f766e"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "RiverBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13,
    )
    disclaimer_style = ParagraphStyle(
        "RiverDisclaimer",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#92400e"),
        backColor=colors.HexColor("#fef3c7"),
        borderPadding=6,
    )

    reports_list = list(reports)
    hotspots_list = list(hotspots)
    readings_list = list(readings)
    recs_list = list(recommendations)

    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    scope_label = location_filter if location_filter else "All Narmada River Ghats (Jabalpur Region)"

    story = [
        Paragraph("Project Narmada – RiverSentry AI", title_style),
        Paragraph("<b>Environmental Intelligence & Pollution Assessment Report</b>", body_style),
        Paragraph(f"Scope: {scope_label} &nbsp;|&nbsp; Generated: {generated_at}", body_style),
        Spacer(1, 8),
        Paragraph(
            "<b>Scientific & AI Disclaimer:</b> Visual AI detects visible floating waste only "
            "and cannot determine chemical contamination. Simulated or demo water-quality readings are "
            "explicitly flagged. This platform does NOT declare water safe to drink; certified laboratory "
            "testing is required for potable water assessment.",
            disclaimer_style,
        ),
        Spacer(1, 10),
        Paragraph("1. Executive Summary", heading_style),
        Paragraph(
            f"Total Pollution Reports Analyzed: <b>{len(reports_list)}</b> &nbsp;|&nbsp; "
            f"Active Hotspots Tracked: <b>{len(hotspots_list)}</b> &nbsp;|&nbsp; "
            f"Water Readings Reviewed: <b>{len(readings_list)}</b> "
            f"(Anomalies Flagged: <b>{sum(1 for r in readings_list if r.is_anomaly)}</b>)",
            body_style,
        ),
    ]

    story.append(Paragraph("2. Priority Pollution Hotspots", heading_style))
    hotspot_rows = [["Location", "Reports", "Verified", "Avg Severity", "Score", "Risk"]]
    for h in hotspots_list[:10]:
        hotspot_rows.append(
            [
                h.location_name,
                str(h.report_count),
                str(h.verified_count),
                f"{h.avg_severity:.1f}/10",
                f"{h.hotspot_score:.1f}",
                h.risk_category.upper(),
            ]
        )
    if len(hotspot_rows) == 1:
        hotspot_rows.append(["No hotspot data available", "-", "-", "-", "-", "-"])
    story.append(_styled_table(hotspot_rows, [5.2 * cm, 2.0 * cm, 2.0 * cm, 2.6 * cm, 2.0 * cm, 3.0 * cm]))

    story.append(Paragraph("3. Recent Pollution Reports & AI Detections", heading_style))
    report_rows = [["ID", "Location", "Status", "Severity", "Primary Waste / Confidence", "Date"]]
    for r in reports_list[:12]:
        ai_summary = (
            f"{r.ai_result.primary_category} ({r.ai_result.confidence * 100:.0f}%)"
            if r.ai_result
            else "Pending AI"
        )
        report_rows.append(
            [
                f"#{r.id}",
                r.location_name[:28],
                r.status.upper(),
                f"{r.severity_score:.1f}",
                ai_summary[:28],
                r.report_date.strftime("%Y-%m-%d"),
            ]
        )
    if len(report_rows) == 1:
        report_rows.append(["-", "No reports matching filter", "-", "-", "-", "-"])
    story.append(_styled_table(report_rows, [1.2 * cm, 4.2 * cm, 2.3 * cm, 1.8 * cm, 4.8 * cm, 2.5 * cm]))

    story.append(Paragraph("4. Water Quality Intelligence Summary", heading_style))
    water_rows = [["Station", "pH", "DO (mg/L)", "Turbidity (NTU)", "Anomaly", "Source"]]
    for w in readings_list[:12]:
        water_rows.append(
            [
                w.station_name[:28],
                f"{w.ph:.2f}",
                f"{w.dissolved_oxygen:.2f}",
                f"{w.turbidity:.1f}",
                "YES" if w.is_anomaly else "Normal",
                "Simulated" if w.is_simulated else "Verified",
            ]
        )
    if len(water_rows) == 1:
        water_rows.append(["No water readings available", "-", "-", "-", "-", "-"])
    story.append(_styled_table(water_rows, [4.8 * cm, 1.8 * cm, 2.4 * cm, 2.8 * cm, 2.3 * cm, 2.7 * cm]))

    story.append(Paragraph("5. AI-Generated Conservation & Authority Recommendations", heading_style))
    if recs_list:
        for rec in recs_list[:8]:
            story.append(
                Paragraph(
                    f"<b>[{rec.priority.upper()}] {rec.location_name} – {rec.category}:</b> {rec.summary}",
                    body_style,
                )
            )
            for item in rec.action_items[:3]:
                story.append(Paragraph(f"&nbsp;&nbsp;• {item}", body_style))
            story.append(Spacer(1, 4))
    else:
        story.append(Paragraph("No active recommendations generated yet.", body_style))

    doc.build(story)
    return buffer.getvalue()
