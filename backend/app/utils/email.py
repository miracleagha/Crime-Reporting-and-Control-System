"""Email service using Brevo (Sendinblue) API."""

import logging
from typing import Optional

import sib_api_v3_sdk
from sib_api_v3_sdk.rest import ApiException

from app.config import get_settings

logger = logging.getLogger(__name__)


def _get_api_instance():
    """Get configured Brevo API instance."""
    settings = get_settings()
    configuration = sib_api_v3_sdk.Configuration()
    configuration.api_key["api-key"] = settings.BREVO_API_KEY
    return sib_api_v3_sdk.TransactionalEmailsApi(
        sib_api_v3_sdk.ApiClient(configuration)
    )


async def send_email(
    to_email: str,
    to_name: str,
    subject: str,
    html_content: str,
) -> bool:
    """Send an email via Brevo transactional email API."""
    settings = get_settings()

    if not settings.BREVO_API_KEY or settings.BREVO_API_KEY == "your-brevo-key":
        logger.warning("Brevo API key not configured. Email not sent.")
        return False

    try:
        api_instance = _get_api_instance()
        send_smtp_email = sib_api_v3_sdk.SendSmtpEmail(
            to=[{"email": to_email, "name": to_name}],
            sender={"email": settings.ADMIN_EMAIL, "name": "Crime Reporting System"},
            subject=subject,
            html_content=html_content,
        )
        api_instance.send_transac_email(send_smtp_email)
        logger.info(f"Email sent to {to_email}: {subject}")
        return True
    except ApiException as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False


async def send_new_report_notification(
    admin_email: str,
    reporter_name: str,
    crime_type: str,
    location: str,
    incident_date: str,
):
    """Send notification to admin about a new report."""
    subject = f"New Crime Report Submitted - {crime_type.replace('_', ' ').title()}"
    html_content = f"""
    <html>
    <body>
        <h2>New Crime Report Submitted</h2>
        <p>A new crime report has been submitted with the following details:</p>
        <ul>
            <li><strong>Reporter:</strong> {reporter_name}</li>
            <li><strong>Crime Type:</strong> {crime_type.replace('_', ' ').title()}</li>
            <li><strong>Location:</strong> {location}</li>
            <li><strong>Incident Date:</strong> {incident_date}</li>
        </ul>
        <p>Please log in to the admin dashboard to review this report.</p>
    </body>
    </html>
    """
    await send_email(admin_email, "Admin", subject, html_content)


async def send_status_update_notification(
    reporter_email: str,
    reporter_name: str,
    report_id: str,
    new_status: str,
    admin_notes: Optional[str] = None,
):
    """Send notification to reporter when status changes."""
    subject = f"Report Status Update - {new_status.replace('_', ' ').title()}"
    notes_html = f"<p><strong>Admin Notes:</strong> {admin_notes}</p>" if admin_notes else ""
    html_content = f"""
    <html>
    <body>
        <h2>Report Status Updated</h2>
        <p>Dear {reporter_name},</p>
        <p>Your crime report (ID: {report_id}) status has been updated to:
           <strong>{new_status.replace('_', ' ').title()}</strong></p>
        {notes_html}
        <p>You can view the full details in your dashboard.</p>
    </body>
    </html>
    """
    await send_email(reporter_email, reporter_name, subject, html_content)


async def send_welcome_email(user_email: str, user_name: str):
    """Send welcome email to new user."""
    subject = "Welcome to the Crime Reporting System"
    html_content = f"""
    <html>
    <body>
        <h2>Welcome, {user_name}!</h2>
        <p>Your account has been successfully created.</p>
        <p>You can now submit crime reports and track their status through your dashboard.</p>
        <p>If you have any questions, please contact the administration.</p>
    </body>
    </html>
    """
    await send_email(user_email, user_name, subject, html_content)


async def send_resolution_notification(
    reporter_email: str,
    reporter_name: str,
    report_id: str,
):
    """Send notification when a report is resolved."""
    settings = get_settings()
    subject = "Your Crime Report Has Been Resolved"
    html_content = f"""
    <html>
    <body>
        <h2>Report Resolved</h2>
        <p>Dear {reporter_name},</p>
        <p>Your crime report (ID: {report_id}) has been resolved.</p>
        <p>You can view the judgment report and lessons learned in your dashboard.</p>
        <p><a href="{settings.FRONTEND_URL}/reports/{report_id}">View Report</a></p>
    </body>
    </html>
    """
    await send_email(reporter_email, reporter_name, subject, html_content)
