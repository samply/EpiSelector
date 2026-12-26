import React from 'react'
import '../App.css';
import { useTranslation } from 'react-i18next';
import DKFZLogo from '../assets/dkfz_logo.webp';
import UMMLogo from '../assets/mannheim_clinic_logo.png'
import MFLogo from '../assets/mannheim_faculty_logo.png';

function Foot() {
    const { t } = useTranslation();

    return (
        <div className="Foot">
            <img src={DKFZLogo} alt={t('common:logo.dkfz')} className="imgDKFZLogo" />
            <img src={UMMLogo} alt={t('common:logo.umm')} className ="imgUMMLogo"/>
            <img src={MFLogo} alt={t('common:logo.medicalFaculty')} className="imgMFLogo"/>
        </div>
    );
}

export default Foot;
