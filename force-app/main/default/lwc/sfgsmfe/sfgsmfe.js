import { LightningElement, track } from 'lwc';

export default class Sfgsmfe extends LightningElement {
    dialogRef;
    resultRef;
    genStudioLoaded = false;

    connectedCallback() {
        this.loadGenStudioScript();
    }

    async loadGenStudioScript() {
        try {
            // Load GenStudio UMD script directly from Adobe URL
            const script = document.createElement('script');
            script.src = 'https://experience.adobe.com/solutions/GenStudio-experience-selector-mfe/static-assets/resources/@genstudio/experience-selector/umd/standalone.js';
            
            script.onload = () => {
                this.genStudioLoaded = true;
                console.log('GenStudio UMD script loaded from Adobe URL');
                console.log('GenStudioExperienceSelector available:', !!window.GenStudioExperienceSelector);
            };
            
            script.onerror = () => {
                console.error('Failed to load GenStudio from Adobe URL');
            };
            
            document.head.appendChild(script);
        } catch (error) {
            console.error('Error loading GenStudio:', error);
        }
    }

    renderedCallback() {
        // Set up DOM references after render
        if (!this.dialogRef) {
            this.dialogRef = this.template.querySelector('[data-id="dialog"]');
            this.resultRef = this.template.querySelector('[data-id="result"]');
        }
    }

onSelectionConfirmed = (experience) => {
    this.dialogRef?.close();
    this.resultRef.textContent = JSON.stringify(experience, null, 2);
}

openDialog() {
    if (!this.genStudioLoaded || !window.GenStudioExperienceSelector) {
        console.error('GenStudioExperienceSelector not loaded yet. Please try again.');
        if (this.resultRef) {
            this.resultRef.textContent = 'GenStudio script not loaded yet. Please try again.';
        }
        return;
    }
    
    window.GenStudioExperienceSelector.renderExperienceSelectorWithSUSI(
        this.dialogRef,
        {
            imsOrg: 'C683509F655B5C760A495E7E@AdobeOrg', // Replace with your IMS Organization ID (press Ctrl+i in GenStudio to open User Data Debugger, then copy Current Org ID)
            susiConfig: {
                clientId: 'genstudio-sf-experienceselectormfe', // Provided by your Adobe support engineer during onboarding
            },
            customFilters: [
                // Multiple array elements are combined with OR logic. Example filters:
                // 'genstudio-channel:email',
                // 'genstudio-externalTemplateId:two-pods',
                // To combine with AND, use a single string:
                // 'genstudio-channel:email AND genstudio-externalTemplateId:no-pod-duplicate-fields',
            ],
            isOpen: true,
            onDismiss: () => this.dialogRef?.close(),
            onSelectionConfirmed: this.onSelectionConfirmed
        }
    );

    this.dialogRef?.showModal();
}
}