import Link from "next/link";
import Button from "@/components/ui/Button";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import RefreshButton from "@/components/layout/RefreshButton";
import SideMenuToggle from "@/components/layout/SideMenuToggle";
import ThemeSelector from "@/components/layout/ThemeSelector";
import Logo from "@/components/layout/Logo";
import { auth, signOut } from "@/lib/auth";

export default async function Navbar() {
    const session = await auth();

    return (
        <header className="w-full bg-(--panel)">
            <div className="mx-auto flex h-14 items-center justify-between px-4">
                <div className="flex items-center gap-2">
                    {session?.user && <SideMenuToggle />}
                    {/* Logo */}
                    <Link
                        href="/"
                        className="flex items-center gap-2 text-lg font-semibold tracking-tight text-(--panel-text)"
                    >
                        <Logo size={24} />
                        Sticker
                    </Link>
                </div>

                <nav className="flex items-center gap-4 text-sm text-neutral-600">
                    {session?.user ? (
                        <>
                            <ThemeSelector />
                            <RefreshButton />
                            <form
                                action={async () => {
                                    "use server";
                                    await signOut({ redirectTo: "/" });
                                }}
                            >
                                <Button type="submit" variant="secondary" size="sm">
                                    Sign out
                                </Button>
                            </form>
                        </>
                    ) : (
                        <GoogleSignInButton size="sm" />
                    )}
                </nav>
            </div>
        </header>
    );
}
