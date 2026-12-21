// Registry-derived language list; UI components never import the i18n singleton directly.
import React from 'react';

const LocaleContext = React.createContext(null);

export default LocaleContext;
