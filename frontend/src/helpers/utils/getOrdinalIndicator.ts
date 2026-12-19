function getOrdinalIndicator(number: number) {
    // Handle special cases like 11th, 12th, 13th
    const specialCases = [11, 12, 13];
    const remainder = number % 100;

    if (specialCases.includes(remainder)) {
        return `${number}th`;
    }

    // Determine the ordinal indicator based on the last digit
    const lastDigit = number % 10;

    switch (lastDigit) {
        case 1:
            return `${number}st`;
        case 2:
            return `${number}nd`;
        case 3:
            return `${number}rd`;
        default:
            return `${number}th`;
    }
}

export default getOrdinalIndicator;
