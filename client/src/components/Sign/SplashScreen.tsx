import Clock from './Clock';
import flightRoute from '../../assets/images/flight-route.svg';

export default function SplashScreen() {
    return (
        <div className="hidden lg:flex lg:w-2/5 xl:w-1/3 flex-col bg-gray-900 px-10 relative overflow-hidden">
            <img src={flightRoute} alt="" className="absolute inset-0 w-full h-full object-cover" />

            <div className="relative flex-1 flex flex-col items-center justify-center">
                <div className="bg-gray-900 border border-white/10 px-8 py-5">
                    <p dir="rtl" lang="he" className="text-6xl font-bold text-white">שח"ק</p>
                </div>
            </div>

            <div className="relative">
                <Clock />
            </div>
        </div>
    );
}
