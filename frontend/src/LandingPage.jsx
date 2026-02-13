import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
import {
    ArrowDown, Cpu, ShieldCheck, AlertTriangle, Truck,
    Sprout, Store, ScanLine, Thermometer, Wifi, Lock, Eye,
    ChevronRight, Zap, TrendingDown, Bell, FileCheck
} from "lucide-react";
import "./LandingPage.css";

/* ── Fade-in wrapper ──────────────────────────────────────────── */
const Reveal = ({ children, delay = 0, className = "" }) => {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, margin: "-80px" });
    return (
        <motion.div
            ref={ref}
            className={className}
            initial={{ opacity: 0, y: 40 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay, ease: [.22, 1, .36, 1] }}
        >
            {children}
        </motion.div>
    );
};

/* ── Counter animation ────────────────────────────────────────── */
const Counter = ({ value, suffix = "" }) => {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true });
    return (
        <motion.span
            ref={ref}
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
        >
            {inView ? value : "0"}{suffix}
        </motion.span>
    );
};

export default function LandingPage() {
    const { scrollYProgress } = useScroll();
    const heroImgY = useTransform(scrollYProgress, [0, 0.3], ["0%", "15%"]);

    return (
        <div className="lp">

            {/* ═══════════ 1. HERO ═══════════ */}
            <section className="lp-hero">
                <div className="lp-hero__bg">
                    <motion.img
                        src="/images/hero_farm.png"
                        alt="Aerial farmland"
                        style={{ y: heroImgY }}
                    />
                </div>
                <div className="lp-hero__content">
                    <Reveal>
                        <span className="lp-badge lp-badge--green">
                            <Sprout size={14} /> IoT + AI + Blockchain
                        </span>
                    </Reveal>
                    <Reveal delay={0.15}>
                        <h1 style={{ marginTop: "1.5rem" }}>
                            Food Should<br />Carry Truth
                        </h1>
                    </Reveal>
                    <Reveal delay={0.3}>
                        <p>
                            Farmers lose money. Buyers lose trust. Because what happens
                            between harvest and shelf is invisible. Until now.
                        </p>
                    </Reveal>
                    <Reveal delay={0.45}>
                        <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
                            <Link to="/verify" className="lp-cta">
                                See a Batch Travel <ChevronRight size={18} />
                            </Link>
                            <Link to="/login" className="lp-cta lp-cta--ghost">
                                System Login
                            </Link>
                        </div>
                    </Reveal>
                </div>
                <motion.div
                    className="lp-scroll-hint"
                    animate={{ y: [0, 8, 0] }}
                    transition={{ duration: 2, repeat: Infinity }}
                >
                    <ArrowDown size={20} />
                    <span>Scroll to explore</span>
                </motion.div>
            </section>

            {/* ═══════════ 2. THE HIDDEN PROBLEM ═══════════ */}
            <section className="lp-split">
                <div className="lp-split__text">
                    <Reveal>
                        <span className="lp-badge lp-badge--red">
                            <AlertTriangle size={14} /> The Problem
                        </span>
                        <h2 style={{ marginTop: "1.5rem" }}>The Invisible<br />Journey</h2>
                    </Reveal>
                    <Reveal delay={0.15}>
                        <p>
                            A tomato travels 1,500 km from farm to supermarket.
                            It looks perfect on the shelf.
                        </p>
                        <p>
                            But did the cooling truck fail at kilometre 400?
                            Did the temperature spike to 32°C for six hours?
                        </p>
                        <p style={{ color: "var(--lp-danger)", fontWeight: 600 }}>
                            Nobody knows. And everyone pays the price.
                        </p>
                    </Reveal>
                </div>
                <div className="lp-split__media">
                    <img src="/images/farmer.png" alt="Farmer harvesting tomatoes" />
                </div>
            </section>

            {/* ═══════════ 3. DIGITAL WITNESS ═══════════ */}
            <section className="lp-split lp-split--reverse">
                <div className="lp-split__text">
                    <Reveal>
                        <span className="lp-badge lp-badge--green">
                            <Cpu size={14} /> Digital Witness
                        </span>
                        <h2 style={{ marginTop: "1.5rem" }}>Every Crate Gets<br />a Guardian</h2>
                    </Reveal>
                    <Reveal delay={0.15}>
                        <p>
                            A tiny sensor is attached to every shipment. It never sleeps.
                            Temperature, humidity, location — recorded every 5 minutes.
                        </p>
                        <p>
                            Tamper-proof. Cryptographically signed. Impossible to fake.
                        </p>
                    </Reveal>
                    <Reveal delay={0.3}>
                        <div className="lp-tags">
                            <div className="lp-tag"><Thermometer size={18} /> Temperature</div>
                            <div className="lp-tag"><Wifi size={18} /> Real-time</div>
                            <div className="lp-tag"><Lock size={18} /> ECDSA Signed</div>
                            <div className="lp-tag"><Eye size={18} /> Always On</div>
                        </div>
                    </Reveal>
                </div>
                <div className="lp-split__media">
                    <img src="/images/iot_sensor.png" alt="IoT sensor on produce crate" />
                </div>
            </section>

            {/* ═══════════ 4. LIVE JOURNEY ═══════════ */}
            <section className="lp-journey">
                <Reveal>
                    <span className="lp-badge lp-badge--green" style={{ marginBottom: "1.5rem" }}>
                        <Truck size={14} /> Live Tracking
                    </span>
                    <h2>Farm → Fork, Visible</h2>
                    <p>Every handoff, every warehouse, every kilometre — tracked and verified.</p>
                </Reveal>

                <div className="lp-journey__track">
                    {[
                        { icon: Sprout, label: "Harvested", temp: "22°C", status: "safe" },
                        { icon: Truck, label: "In Transit", temp: "24°C", status: "safe" },
                        { icon: AlertTriangle, label: "Alert Zone", temp: "32°C", status: "danger" },
                        { icon: Store, label: "Warehouse", temp: "18°C", status: "safe" },
                        { icon: ScanLine, label: "Market", temp: "20°C", status: "safe" },
                    ].map((step, i) => (
                        <Reveal key={i} delay={i * 0.12} className="lp-journey__step">
                            {i < 4 && (
                                <div className={`lp-journey__connector ${step.status === "danger" ? "lp-journey__connector--danger" : ""}`} />
                            )}
                            <div className={`lp-journey__icon ${step.status === "danger" ? "lp-journey__icon--danger" : ""}`}>
                                <step.icon size={24} />
                            </div>
                            <div className="lp-journey__label">{step.label}</div>
                            <div className="lp-journey__temp" style={{
                                color: step.status === "danger" ? "var(--lp-danger)" : "var(--lp-accent)"
                            }}>
                                {step.temp}
                            </div>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* ═══════════ 5. FRAUD MOMENT ═══════════ */}
            <section className="lp-fraud">
                <div className="lp-inner" style={{ textAlign: "center" }}>
                    <Reveal>
                        <span className="lp-badge lp-badge--red" style={{ marginBottom: "1.5rem" }}>
                            <Zap size={14} /> Automated Response
                        </span>
                        <h2 style={{ fontSize: "clamp(2rem,4vw,3rem)", margin: "0 auto 2rem" }}>
                            Cold Chain Broken
                        </h2>
                    </Reveal>

                    <Reveal delay={0.2}>
                        <motion.div
                            className="lp-fraud__card"
                            animate={{ x: [-1, 1, -1, 1, 0] }}
                            transition={{ duration: 0.3, repeat: Infinity, repeatDelay: 3 }}
                        >
                            <AlertTriangle size={48} color="var(--lp-danger)" />
                            <div className="lp-fraud__temp">28.4°C</div>
                            <span className="lp-badge lp-badge--red">Anomaly Detected</span>

                            <ul className="lp-fraud__list">
                                <li><Bell size={18} /> Alert sent to all stakeholders</li>
                                <li><TrendingDown size={18} /> Quality score automatically reduced</li>
                                <li><FileCheck size={18} /> Batch flagged as non-compliant</li>
                                <li><Lock size={18} /> Event permanently recorded on blockchain</li>
                            </ul>
                        </motion.div>
                    </Reveal>
                </div>
            </section>

            {/* ═══════════ 6. FAIR PRICE ═══════════ */}
            <section className="lp-split">
                <div className="lp-split__text">
                    <Reveal>
                        <span className="lp-badge lp-badge--green">
                            <Zap size={14} /> AI Pricing
                        </span>
                        <h2 style={{ marginTop: "1.5rem" }}>Nobody Negotiates<br />Blindly Anymore</h2>
                    </Reveal>
                    <Reveal delay={0.15}>
                        <p>
                            Our AI calculates a fair price based on real data:
                            quality score, storage conditions, and market rates.
                        </p>
                        <p>
                            Farmers get rewarded for maintaining quality.
                            Buyers pay exactly what the product is worth.
                        </p>
                    </Reveal>
                    <Reveal delay={0.3}>
                        <div className="lp-price__card">
                            <div className="lp-price__row">
                                <span style={{ color: "var(--lp-text-muted)" }}>Market Rate</span>
                                <span>₹ 50 / kg</span>
                            </div>
                            <div className="lp-price__row">
                                <span style={{ color: "var(--lp-text-muted)" }}>Quality Score</span>
                                <span style={{ color: "var(--lp-accent)" }}>87 / 100</span>
                            </div>
                            <div className="lp-price__row">
                                <span style={{ color: "var(--lp-danger)" }}>Spoilage Penalty</span>
                                <span style={{ color: "var(--lp-danger)" }}>− ₹ 6.50</span>
                            </div>
                            <div className="lp-price__row lp-price__row--total">
                                <span>Fair Price</span>
                                <span style={{ color: "var(--lp-accent)", fontSize: "1.4rem" }}>₹ 43.50 / kg</span>
                            </div>
                        </div>
                    </Reveal>
                </div>
                <div className="lp-split__media">
                    <img src="/images/cold_chain.png" alt="Cold chain transport" />
                </div>
            </section>

            {/* ═══════════ 7. BLOCKCHAIN TRUST ═══════════ */}
            <section className="lp-split lp-split--reverse">
                <div className="lp-split__text">
                    <Reveal>
                        <span className="lp-badge lp-badge--green">
                            <Lock size={14} /> Immutable
                        </span>
                        <h2 style={{ marginTop: "1.5rem" }}>History That<br />Cannot Be Edited</h2>
                    </Reveal>
                    <Reveal delay={0.15}>
                        <p>
                            Every temperature reading, every handoff, every quality score
                            is anchored on Ethereum. Permanently.
                        </p>
                        <p style={{ fontStyle: "italic", color: "var(--lp-text-muted)" }}>
                            "Not even we can change the record."
                        </p>
                    </Reveal>
                    <Reveal delay={0.3}>
                        <div className="lp-blocks">
                            {[
                                { num: "#11381", hash: "0x8a7d...4f91", event: "Batch Created" },
                                { num: "#11382", hash: "0xb2c1...e7a3", event: "Sensor Anchored" },
                                { num: "#11383", hash: "0xf4e8...2d56", event: "Certificate Issued" },
                            ].map((b, i) => (
                                <Reveal key={i} delay={i * 0.1}>
                                    <div className="lp-block">
                                        <div className="lp-block__number">Block {b.num}</div>
                                        <div className="lp-block__hash">{b.hash}</div>
                                        <div style={{ marginTop: "8px", color: "var(--lp-text)", fontSize: "0.85rem" }}>{b.event}</div>
                                        <div className="lp-block__status">
                                            <div className="lp-block__dot" /> Verified
                                        </div>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </Reveal>
                </div>
                <div className="lp-split__media">
                    <img src="/images/blockchain.png" alt="Blockchain network" />
                </div>
            </section>

            {/* ═══════════ 8. CONSUMER SCAN ═══════════ */}
            <section className="lp-split">
                <div className="lp-split__text">
                    <Reveal>
                        <span className="lp-badge lp-badge--green">
                            <ScanLine size={14} /> Consumer Trust
                        </span>
                        <h2 style={{ marginTop: "1.5rem" }}>Scan to<br />Believe</h2>
                    </Reveal>
                    <Reveal delay={0.15}>
                        <p>
                            Every product carries a QR code. One scan reveals
                            the entire story: origin, journey, violations, certifications.
                        </p>
                        <p>
                            No app needed. No sign-up. Just truth.
                        </p>
                    </Reveal>
                    <Reveal delay={0.3}>
                        <Link to="/verify" className="lp-cta">
                            Try Verification <ChevronRight size={18} />
                        </Link>
                    </Reveal>
                </div>
                <div className="lp-split__media">
                    <img src="/images/consumer_scan.png" alt="Consumer scanning QR code" />
                </div>
            </section>

            {/* ═══════════ 9. IMPACT ═══════════ */}
            <section className="lp-impact">
                <Reveal>
                    <h2>Real Impact</h2>
                </Reveal>
                <div className="lp-impact__grid">
                    {[
                        { value: "100", suffix: "%", label: "End-to-End Traceability" },
                        { value: "30", suffix: "%", label: "Less Food Waste" },
                        { value: "Fair", suffix: "", label: "Pricing for Every Farmer" },
                    ].map((item, i) => (
                        <Reveal key={i} delay={i * 0.15}>
                            <div className="lp-impact__card">
                                <div className="lp-impact__number">
                                    <Counter value={item.value} suffix={item.suffix} />
                                </div>
                                <div className="lp-impact__label">{item.label}</div>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* ═══════════ 10. CLOSING ═══════════ */}
            <section className="lp-closing">
                <Reveal>
                    <h1>We Didn't Build a<br />Supply Chain System.</h1>
                    <p>We built a trust infrastructure.</p>
                </Reveal>
                <Reveal delay={0.2}>
                    <div className="lp-closing__ctas">
                        <Link to="/verify" className="lp-cta">
                            Verify a Sample Batch <ChevronRight size={18} />
                        </Link>
                        <Link to="/login" className="lp-cta lp-cta--ghost">
                            Explore the System
                        </Link>
                    </div>
                </Reveal>
            </section>

            {/* ═══════════ FOOTER ═══════════ */}
            <footer className="lp-footer">
                © 2026 CropTrace — Trust From Farm To Fork. Built with Blockchain, IoT & AI.
            </footer>
        </div>
    );
}
