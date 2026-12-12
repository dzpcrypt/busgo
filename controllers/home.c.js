// TV3 - Trang chủ
import stationM from '../models/station.m.js';
import newsM from '../models/news.m.js';
import promotionM from '../models/promotion.m.js';
import tripM from '../models/trip.m.js';

export const getHome = async (req, res) => {
    const cities = await stationM.cities();
    const routes = await tripM.homeRoutes();
    const promotions = (await promotionM.current()).slice(0, 3);
    const news = await newsM.latest(3);
    const today = new Date().toLocaleDateString('en-CA');   // dạng YYYY-MM-DD
    res.render('home/index', { cities, routes, promotions, news, today, searchDate: today });
};
