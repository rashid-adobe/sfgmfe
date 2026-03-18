import { LightningElement, track } from 'lwc';
import createEmailTemplate from '@salesforce/apex/EmailTemplateController.createEmailTemplate';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class Sfgsmfe extends LightningElement {
    dialogRef;
    genStudioLoaded = false;

    folderId = '00lgL000007Jivl';

    @track loadError;
    @track selectedJson = '';
    @track decodedHtml = '';
    @track showDecoded = false;
    @track showPreview = false;
    @track isCreating = false;

    /** Stored raw experience for Create Email Template */
    _selectedRaw = null;

    get decodedButtonLabel() {
        return this.showDecoded ? 'Hide decoded' : 'Show decoded';
    }
    get previewButtonLabel() {
        return this.showPreview ? 'Hide preview' : 'Show HTML Preview';
    }

    connectedCallback() {
        this.loadGenStudioScript();
    }

    async loadGenStudioScript() {
        try {
            const script = document.createElement('script');
            script.src = 'https://experience.adobe.com/solutions/GenStudio-experience-selector-mfe/static-assets/resources/@genstudio/experience-selector/umd/standalone.js';
            script.onload = () => {
                this.genStudioLoaded = true;
                this.loadError = null;
                console.log('GenStudio UMD script loaded from Adobe URL');
            };
            script.onerror = () => {
                this.loadError = 'Failed to load GenStudio script.';
                console.error('Failed to load GenStudio from Adobe URL');
            };
            document.head.appendChild(script);
        } catch (error) {
            this.loadError = (error && error.message) ? error.message : 'Error loading GenStudio';
            console.error('Error loading GenStudio:', error);
        }
    }

    renderedCallback() {
        if (!this.dialogRef) {
            this.dialogRef = this.template.querySelector('[data-id="dialog"]');
        }
    }

    onSelectionConfirmed = (experience) => {
        this.dialogRef?.close();
        const raw = Array.isArray(experience) ? experience[0] : experience;
        this._selectedRaw = raw;
        this.selectedJson = JSON.stringify(raw, null, 2);
        this.showDecoded = false;
        this.showPreview = false;

        if (!raw?.content) {
            this.decodedHtml = '';
            this.showToast('No content', 'Selected experience has no content.', 'warning');
            return;
        }
        try {
            this.decodedHtml = this.decodeBase64Utf8(raw.content);
        } catch (e) {
            this.decodedHtml = '';
            this.showToast('Decode error', 'Failed to decode HTML content: ' + (e.message || e), 'error');
        }
    };

    handleShowDecodedClick() {
        this.showDecoded = !this.showDecoded;
    }

    handleShowPreviewClick() {
        if (this.showPreview) {
            this.showPreview = false;
            return;
        }
        if (!this.decodedHtml) {
            this.showToast('No HTML', 'No decoded HTML available to preview.', 'warning');
            return;
        }
        this.showDecoded = false;
        this.showPreview = true;
        setTimeout(() => this._renderHtmlPreview(this.decodedHtml), 0);
    }

    _sanitizeHtml(unsafeHtml) {
        if (!unsafeHtml) return '';
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(unsafeHtml, 'text/html');
            doc.querySelectorAll('script, style').forEach((el) => el.remove());
            const all = doc.querySelectorAll('*');
            all.forEach((el) => {
                [...el.attributes].forEach((attr) => {
                    if (/^on/i.test(attr.name)) {
                        el.removeAttribute(attr.name);
                        return;
                    }
                    if ((attr.name === 'href' || attr.name === 'src') && /^\s*javascript:/i.test(attr.value)) {
                        el.removeAttribute(attr.name);
                        return;
                    }
                });
            });
            return doc.body ? doc.body.innerHTML : '';
        } catch (e) {
            console.error('_sanitizeHtml error', e);
            return '';
        }
    }

    _renderHtmlPreview(html) {
        try {
            const previewContainer = this.template.querySelector('[data-id="htmlPreviewContainer"]');
            if (!previewContainer) return;
            const sanitized = this._sanitizeHtml(html);
            previewContainer.innerHTML = sanitized || '';
        } catch (e) {
            console.error('Failed to render HTML preview', e);
        }
    }

    async handleCreateTemplateClick() {
        if (!this._selectedRaw?.content) {
            this.showToast('No content', 'Select an experience first.', 'warning');
            return;
        }
        if (!this.decodedHtml) {
            this.showToast('No decoded HTML', 'Could not decode content.', 'error');
            return;
        }
        const raw = this._selectedRaw;
        const subject = raw.experienceFields?.subject?.fieldValue ?? raw.experienceFields?.headline?.fieldValue ?? 'GenStudio Email';
        const bodyText = raw.experienceFields?.body?.fieldValue ?? '';
        const templateName = 'GenStudio Template'+ Date.now();
        const developerName = 'GenStudioTemplate' + Date.now();

        this.isCreating = true;
        try {
            const templateId = await createEmailTemplate({
                templateName,
                developerName,
                folderId: this.folderId,
                subject,
                html: this.decodedHtml,
                bodyText
            });
            this.showToast('Success', 'Email template created: ' + templateId, 'success');
        } catch (error) {
            const msg = error?.body?.message ?? error?.message ?? String(error);
            this.showToast('Error creating template', msg, 'error');
        } finally {
            this.isCreating = false;
        }
    }

    decodeBase64Utf8(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return new TextDecoder('utf-8').decode(bytes);
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }

    openDialog() {
        if (!this.genStudioLoaded || !window.GenStudioExperienceSelector) {
            this.loadError = 'GenStudio script not loaded yet. Please try again.';
            return;
        }
        this.loadError = null;
        window.GenStudioExperienceSelector.renderExperienceSelectorWithSUSI(
            this.dialogRef,
            {
                imsOrg: 'C683509F655B5C760A495E7E@AdobeOrg',
                susiConfig: { clientId: 'genstudio-sf-experienceselectormfe' },
                customFilters: [],
                isOpen: true,
                onDismiss: () => this.dialogRef?.close(),
                onSelectionConfirmed: this.onSelectionConfirmed
            }
        );
        this.dialogRef?.showModal();
    }
}
