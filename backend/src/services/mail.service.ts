import { MailerService } from "@nestjs-modules/mailer";
import { Injectable } from "@nestjs/common";

interface MailServiceInterface {
    success: boolean,
    message: string
}

@Injectable()
export class MailService {
    constructor(
        private readonly mailerService: MailerService
    ) { }

    async send(to: string, subject: string, body: string = "This is test email"): Promise<MailServiceInterface> {
        try {
            await this.mailerService.sendMail({
                from: process.env.SMTP_APP_USER,
                to,
                subject,
                html: body,
            });
            return { success: true, message: 'Email sent successfully' };
        } catch (error) {
            console.error('Error sending email:', error);
            return { success: false, message: 'Failed to send email' };
        }
    }
}