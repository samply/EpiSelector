import React from 'react'
import '../App.css';
import DKFZLogo from '../assets/dkfz_logo.webp';
import UMMLogo from '../assets/mannheim_clinic_logo.png'
import MFLogo from '../assets/mannheim_faculty_logo.png';

function Foot() {
    return (
        <div className="Foot">
            <img src={DKFZLogo} alt="DKFZ Logo" className="imgDKFZLogo" />
            <img src={UMMLogo} alt="UMM Logo" className ="imgUMMLogo"/>
            <img src={MFLogo} alt="Medizinische Fakultät Logo" className="imgMFLogo"/>
        </div>
    );
}

export default Foot;
