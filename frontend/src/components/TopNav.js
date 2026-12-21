import React, { useState, useContext } from 'react'
import {Link, useNavigate} from 'react-router-dom';
import '../App.css';
import Typography from '@mui/material/Typography';
import { Button, Box, Menu, MenuItem, Avatar, IconButton } from '@mui/material';
import { Person, AccountCircle } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import AppContext from '../AppContext';
import LoginDialog from './auth/LoginDialog';
import LanguageSwitch from './LanguageSwitch';
import { useTranslation } from 'react-i18next';


function TopNav({setWorkflow, setDataSource, setFile, setMatchingMethod, setGroupIndicator, setCovariates, setRatio, setScoreMethod, setAlgorithm,setReplacement, setCaliper}) {
    const [loginDialogOpen, setLoginDialogOpen] = useState(false);
    const [anchorEl, setAnchorEl] = useState(null);
    const { currentUser, logout, isAuthenticated } = useAuth();
    const { t } = useTranslation();
    const navigate = useNavigate();
    
    // AppContext für fallback falls Props nicht verfügbar sind
    const appContext = useContext(AppContext);

    const linkStyle = {
        textDecoration: "none",
        color: 'white'
    };

    const deleteAllData = () => {
        // Verwende Props falls verfügbar, ansonsten AppContext
        const setters = {
            setDataSource: setDataSource || appContext?.setDataSource,
            setFile: setFile || appContext?.setFile,
            setMatchingMethod: setMatchingMethod || appContext?.setMatchingMethod,
            setGroupIndicator: setGroupIndicator || appContext?.setGroupIndicator,
            setCovariates: setCovariates || appContext?.setCovariates,
            setRatio: setRatio || appContext?.setRatio,
            setScoreMethod: setScoreMethod || appContext?.setScoreMethod,
            setAlgorithm: setAlgorithm || appContext?.setAlgorithm,
            setReplacement: setReplacement || appContext?.setReplacement,
            setCaliper: setCaliper || appContext?.setCaliper,
            setWorkflow: setWorkflow || appContext?.setWorkflow
        };

        // Nur aufrufen wenn verfügbar
        if (setters.setDataSource) setters.setDataSource("defaultDataSource");
        if (setters.setFile) setters.setFile("defaultFile");
        if (setters.setMatchingMethod) setters.setMatchingMethod("defaultMatchingMethod");
        if (setters.setGroupIndicator) setters.setGroupIndicator("defaultGroupIndicator");
        if (setters.setCovariates) setters.setCovariates("defaultCovariates");
        if (setters.setRatio) setters.setRatio("defaultRatio");
        if (setters.setScoreMethod) setters.setScoreMethod("defaultScoreMethod");
        if (setters.setAlgorithm) setters.setAlgorithm("defaultAlgorithm");
        if (setters.setReplacement) setters.setReplacement("defaultReplacement");
        if (setters.setCaliper) setters.setCaliper("defaultCaliper");
        if (setters.setWorkflow) setters.setWorkflow("home");
    };

    const handleMenuOpen = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleLogout = () => {
        logout();
        handleMenuClose();
        deleteAllData(); // Reset all form data on logout
    };

    const handleProfileClick = () => {
        handleMenuClose();
        navigate('/profile'); // Navigate to profile page
    };

    return (
        <div className="TopNav" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h5" sx={{ paddingTop:"1%", paddingBottom:"0.5%", paddingLeft:"2%"}}>
                <Link to='/home' onClick={deleteAllData} style={linkStyle}>EpiSelector</Link>
            </Typography>
            
            <Box sx={{ paddingRight: "2%", display: 'flex', alignItems: 'center', gap: 1 }}>
                <LanguageSwitch />
                {isAuthenticated ? (
                    <>
                        <Typography variant="body2" sx={{ color: 'white', mr: 1 }}>
                            {t('auth:nav.welcome', { name: currentUser?.first_name || currentUser?.username })}
                        </Typography>
                        <IconButton
                            onClick={handleMenuOpen}
                            sx={{ color: 'white' }}
                        >
                            <AccountCircle />
                        </IconButton>
                        <Menu
                            anchorEl={anchorEl}
                            open={Boolean(anchorEl)}
                            onClose={handleMenuClose}
                        >
                            <MenuItem onClick={handleProfileClick}>
                                {t('auth:nav.profile')}
                            </MenuItem>
                            <MenuItem onClick={handleLogout}>
                                {t('auth:nav.logout')}
                            </MenuItem>
                        </Menu>
                    </>
                ) : (
                    <Button
                        variant="outlined"
                        sx={{ 
                            color: 'white', 
                            borderColor: 'white',
                            '&:hover': {
                                borderColor: 'white',
                                backgroundColor: 'rgba(255, 255, 255, 0.1)'
                            }
                        }}
                        onClick={() => setLoginDialogOpen(true)}
                        startIcon={<Person />}
                    >
                        {t('auth:nav.login')}
                    </Button>
                )}
            </Box>
            
            <LoginDialog
                open={loginDialogOpen}
                onClose={() => setLoginDialogOpen(false)}
            />
        </div>
    );
}

export default TopNav;
