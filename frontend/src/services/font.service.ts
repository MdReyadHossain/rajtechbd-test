import axios from 'axios';
import { GoogleFontsResponseI } from '../interface/font.interface';

class FontService {
    getPopularGoogleFonts() {
        return axios.get<GoogleFontsResponseI>(
            `https://www.googleapis.com/webfonts/v1/webfonts?key=AIzaSyBbwl3WlRyykkJTxSZ-lto-7Hqc_QN4Oq0&sort=popularity&capability=WOFF2&subset=latin`
        );
    }
}

const fontService = new FontService();

export default fontService;
