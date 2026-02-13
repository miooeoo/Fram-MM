export const formatNumber = (value: string): string => {
    const cleanVal = value.replace(/,/g, '');
    if (!cleanVal) return '';
    const parts = cleanVal.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join('.');
};

export const parseNumber = (value: string): number => {
    return parseFloat(value.replace(/,/g, ''));
};

export const handleNumberChange = (text: string, setter: (val: string) => void) => {
    const clean = text.replace(/[^0-9.]/g, '');
    const parts = clean.split('.');
    if (parts.length > 2) return;
    setter(formatNumber(clean));
};
