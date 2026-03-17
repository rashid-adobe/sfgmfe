public with sharing class EmailTemplateController {
    @AuraEnabled
    public static Id createEmailTemplate(String templateName, String developerName, Id folderId, String subject, String html, String bodyText) {
        // Basic validation
        if (String.isBlank(templateName)) {
            throw new AuraHandledException('templateName is required');
        }
        if (String.isBlank(developerName)) {
            // DeveloperName must be unique-ish and contain no spaces ideal; fallback to templateName without spaces
            developerName = templateName.replaceAll('\\s+','_');
        }
        if (String.isBlank(subject)) {
            subject = templateName;
        }
        if (String.isBlank(html)) {
            throw new AuraHandledException('HTML content is empty');
        }
        // Optional: verify folderId starts with 00l
        if (folderId == null) {
            throw new AuraHandledException('folderId is required (Email Template folder id, starts with 00l...)');
        }

        try {
            EmailTemplate et = new EmailTemplate();
            et.Name = templateName;
            et.DeveloperName = developerName;
            et.FolderId = folderId;
            et.TemplateType = 'custom'; // custom = HTML template
            et.Subject = subject;
            et.HtmlValue = html;
            et.Body = bodyText == null ? '' : bodyText;

            insert et;
            return et.Id;
        } catch (DmlException dmx) {
            // Return details
            String msg = 'DML error creating EmailTemplate: ' + dmx.getMessage();
            System.debug(msg);
            throw new AuraHandledException(msg);
        } catch (Exception ex) {
            String msg = 'Unexpected error creating EmailTemplate: ' + ex.getMessage();
            System.debug(msg);
            throw new AuraHandledException(msg);
        }
    }
}
