import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormControl, FormLabel, MenuItem, Select } from 'convertupleads-theme';
import cookieService from '../../../services/cookie.service';

const localizationList = [
    { value: 'en', label: '🇺🇸 English' },
    { value: 'es', label: '🇪🇦 Spanish' },
    { value: 'pt', label: '🇧🇷 Portuguese' },
    // { value: 'fr', label: 'French' },
];

const currentLang = cookieService.getCookie('lang') || 'en';

const LanguageLocalization = () => {
    const { i18n } = useTranslation();
    const [lang, setLang] = useState(currentLang);

    const changeLanguageHandler = (lang: string) => {
        i18n.changeLanguage(lang);
        cookieService.setCookieForSharable('lang', lang);
        setLang(lang);
        location.reload();
    };

    return (
        <FormControl fullWidth required>
            <FormLabel>{i18n.t('Language')}</FormLabel>
            <Select fullWidth displayEmpty size={'small'} value={lang} onChange={(e: any) => changeLanguageHandler(e.target.value)}>
                {localizationList.map((localization) => (
                    <MenuItem key={localization.value} value={localization.value}>
                        {localization.label}
                    </MenuItem>
                ))}
            </Select>
        </FormControl>
    );
};

export default LanguageLocalization;
