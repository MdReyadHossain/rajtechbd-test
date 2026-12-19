import { useTranslation } from 'react-i18next';

const LanguageLocalizationTest = () => {
    const { t } = useTranslation();

    return (
        <div>
            <h2>{t('Welcome to React')}</h2>
            <h2>{t('dynamic', { count: 1, name: 'test' })}</h2>
        </div>
    );
};

export default LanguageLocalizationTest;
