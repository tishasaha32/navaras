import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Privacy policy",
  description: "What information Navaras collects, why, and how you can see or delete it.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="24 December 2026">
      <p>
        Navaras runs the Navaras Dance Company, Navaras Weddings, Navaras Dresses and the Natyashastra Hub. This page explains what information we collect
        through this website, why we collect it, and what you can ask us to do with it.
      </p>

      <h2>What we collect</h2>
      <h3>When you sign in to the Natyashastra Hub</h3>
      <p>
        You sign in with your Google account, and we receive your name and email address. If you signed in with your phone number before, we keep that
        number with your account. While you learn, we save your progress: the chapters you mark as read, your quiz scores and the chapter you opened last,
        so you can pick up where you left off.
      </p>
      <h3>When you subscribe to our newsletter</h3>
      <p>
        You can subscribe with the form at the bottom of our pages, or with the newsletter box on the login page. We save your email address, the date you
        subscribed and which of the two you used. See <a href="#newsletter">Our newsletter</a> below.
      </p>
      <h3>When you book, ask for a quote or send an enquiry</h3>
      <p>
        The trial class, wedding quote, custom stitching and contact forms don’t save anything on this website. They open WhatsApp (or your email app) with
        your details filled in, and nothing is sent until you press send there. What you send reaches us through WhatsApp or email, and WhatsApp’s or your email
        provider’s own privacy policy applies to that message.
      </p>
      <h3>When you browse</h3>
      <p>
        We use Google Analytics to understand how the site is used, such as which pages are visited and roughly where visitors are. It uses cookies and similar
        technology to do this. You can block these cookies in your browser settings; the site still works without them.
      </p>

      <h2 id="newsletter">Our newsletter</h2>
      <p>The newsletter is an email about new Natyashastra Hub lessons and news from Navaras, including our classes, weddings and dresses.</p>
      <ul>
        <li>
          <strong>Joining.</strong> The login page has a newsletter box, shown both to new learners and to those who already have an account. It is ticked when
          you first see it. If you leave it ticked and log in, we add the email address of your Google account to the newsletter.
        </li>
        <li>
          <strong>It’s optional.</strong> Untick the box before you log in and we won’t add you. Your account and everything in the Hub work just the same.
        </li>
        <li>
          <strong>Stopping.</strong> You can stop at any time: untick the box the next time you log in, or <Link href="/contact">contact us</Link> and we’ll take
          you off the list.
        </li>
        <li>
          <strong>We remember your choice.</strong> If you said no, or asked us to take you off the list, logging in again doesn’t subscribe you. For this we keep a
          coded form of your email address with your choice and its date, not the address itself. You can still subscribe later by ticking the box yourself or
          using the form on our pages.
        </li>
        <li>
          <strong>Your address.</strong> We use it only to send the newsletter, and never sell it or give it to anyone for their own marketing.
        </li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run your Hub account and keep your progress.</li>
        <li>To send the newsletter, if you subscribed to it.</li>
        <li>To reply to your bookings, quotes and enquiries.</li>
        <li>To understand how the site is used and improve it.</li>
      </ul>
      <p>We don’t sell your information, and we don’t share it with anyone except the services below that run the site for us.</p>

      <h2>Who stores it</h2>
      <p>
        Accounts, progress and newsletter addresses are stored with Google Firebase, and analytics are handled by Google Analytics. Google processes this
        information for us under its own privacy and security terms, and it may be stored on servers outside India.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your Hub account and progress while your account exists, and your newsletter address until you unsubscribe. We keep the coded
        note of your newsletter choice for as long as we need it to respect that choice. When you ask us to delete any of these, we delete it.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask us what information we hold about you, ask us to correct it, or ask us to delete your account, your progress or your newsletter
        subscription. Just <Link href="/contact">contact us</Link> and tell us what you’d like.
      </p>

      <h2>Children</h2>
      <p>
        Many of our students are children. If a child under 18 uses the Natyashastra Hub, a parent or guardian should set up and supervise the account, and can
        ask us to delete it at any time. They should also decide about the newsletter box when logging in.
      </p>

      <h2>Changes</h2>
      <p>If we change how we handle your information, we’ll update this page and the date at the top.</p>

      <h2>Questions</h2>
      <p>
        If you have any question about your information, please <Link href="/contact">contact us</Link>.
      </p>
    </LegalPage>
  );
}
