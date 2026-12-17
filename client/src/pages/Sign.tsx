import { useState, type FormEvent } from "react";
import axios from 'axios';
import FormInput from "../components/Sign/FormInput";
import RoleSelector from "../components/Sign/RoleSelector";
import SplashScreen from "../components/Sign/SplashScreen";
import type { Role } from "../types/auth";
import { useUser } from "../contexts/UserContext";
import { setToken, getErrorMessage } from "../lib/auth";
import { Mail, LockKeyhole, UserPen, UserShield, LoaderCircle } from 'lucide-react';

export default function Sign() {
    const { setUser } = useUser();

    const [isLogin, setIsLogin] = useState(true);
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<Role>('USER');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);

        try {
            const url = isLogin ? '/login' : '/register';
            const body = isLogin ? { email: email.trim(), password } : { email: email.trim(), password, name: name.trim(), role };
            const res = await axios.post(url, body);

            const { user, token } = res.data;
            if (!token || !user)
                throw new Error('The server did not return a user and token');

            setToken(token);
            setUser(user);
        }
        catch (err) {
            setError(getErrorMessage(err));
        }
        finally {
            setIsSubmitting(false);
        }
    };

    const toggleMode = () => {
        setIsLogin(!isLogin);
        setError('');
        setPassword('');
    };

    return (
        <div className="min-h-screen flex bg-white font-sans">

            <div className="w-full lg:flex-1 flex items-center justify-center p-8 sm:p-12 overflow-y-auto">
                <div className="w-full max-w-md flex flex-col transition-all duration-300">

                    <div className="mb-10">
                        <p className="text-4xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                            {isLogin ? 'Welcome Back 👋' : 'Create Account'}
                        </p>
                    </div>

                    <form onSubmit={submit} className="flex flex-col space-y-2">

                        {!isLogin && (
                            <FormInput
                                label="Name"
                                type="text"
                                value={name}
                                placeholder="Enter your name"
                                autoComplete="name"
                                icon={<UserPen size={18} />}
                                onChange={setName} />
                        )}

                        <FormInput
                            label="Email Address"
                            type="email"
                            value={email}
                            placeholder="Enter your email"
                            autoComplete="email"
                            icon={<Mail size={18} />}
                            onChange={setEmail} />

                        <FormInput
                            label="Password"
                            type="password"
                            value={password}
                            placeholder="Enter your password"
                            autoComplete={isLogin ? 'current-password' : 'new-password'}
                            minLength={isLogin ? undefined : 8}
                            icon={<LockKeyhole size={18} />}
                            onChange={setPassword} />

                        {!isLogin && (
                            <RoleSelector value={role} onChange={setRole} icon={<UserShield size={18} />} />
                        )}

                        {error && (
                            <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                                {error}
                            </p>
                        )}

                        <div className="pt-6">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-blue-500/30 transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer">
                                {isSubmitting && <LoaderCircle size={18} className="animate-spin" />}
                                {isLogin ? 'Sign In' : 'Register'}
                            </button>
                        </div>
                    </form>

                    <div className="mt-8 text-center">
                        <button
                            type="button"
                            onClick={toggleMode}
                            className="text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline transition-colors focus:outline-none cursor-pointer">
                            {isLogin ? "Don't have an account? Register here" : "Already have an account? Login here"}
                        </button>
                    </div>
                </div>
            </div>

            <SplashScreen />
        </div>
    );
}
