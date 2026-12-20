<?php
declare(strict_types=1);

// Vor Livegang bestätigen: Empfänger und eine Absenderadresse, die beim Hoster auf der Domain existiert.
const EMPFAENGER = 'info@qm-werte.de';
const ABSENDER = 'website@qm-werte.de';

$json = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function ende(int $status, string $meldung): never
{
    global $json;
    http_response_code($status);
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $status === 200, 'meldung' => $meldung]);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Anfrage | QuadratmeterWerte</title><body style="font:1.1rem/1.6 system-ui,sans-serif;color:#16233b;max-width:34rem;margin:4rem auto;padding:0 1.5rem"><p>' . htmlspecialchars($meldung) . '</p><p><a href="./" style="color:#2f7650">Zurück zur Startseite</a></p></body></html>';
    }
    exit;
}

function feld(string $name, int $max = 200): string
{
    $wert = $_POST[$name] ?? '';
    if (!is_string($wert)) {
        return '';
    }
    return mb_substr(trim(str_replace("\0", '', $wert)), 0, $max);
}

function zeile(string $name, int $max = 200): string
{
    return trim(preg_replace('/[\r\n]+/', ' ', feld($name, $max)) ?? '');
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    ende(405, 'Diese Adresse nimmt nur Formulare entgegen.');
}
if (feld('webseite') !== '') {
    ende(200, 'Vielen Dank für Ihre Anfrage.');
}

$typ = zeile('typ', 20) ?: 'kontakt';
if (!in_array($typ, ['kontakt', 'rechner', 'termin'], true)) {
    ende(400, 'Unbekannte Anfrage.');
}

$name = trim(zeile('vorname', 120) . ' ' . zeile('name', 120));
$email = zeile('email', 160);
$telefon = zeile('telefon', 60);
$ort = zeile('ort', 120);

if ($name === '' || $telefon === '' || $ort === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    ende(422, 'Bitte füllen Sie Name, E-Mail, Telefon und Ort vollständig aus.');
}

$sperre = sys_get_temp_dir() . '/qmw-mail-' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unbekannt');
$zeiten = array_filter(
    array_map('intval', is_file($sperre) ? (file($sperre) ?: []) : []),
    static fn (int $t): bool => $t > time() - 600
);
if (count($zeiten) >= 10) {
    ende(429, 'Zu viele Anfragen. Bitte versuchen Sie es in einigen Minuten erneut.');
}
$zeiten[] = time();
file_put_contents($sperre, implode("\n", $zeiten), LOCK_EX);

$kontakt = "Name: $name\nE-Mail: $email\nTelefon: $telefon\nOrt der Immobilie: $ort\n";

if ($typ === 'kontakt') {
    $leistung = zeile('leistung', 80);
    $betreff = 'Kontaktanfrage: ' . ($leistung ?: 'ohne Angabe');
    $text = "Neue Anfrage über das Kontaktformular.\n\n{$kontakt}Leistung: $leistung\n\nNachricht:\n" . feld('nachricht', 4000) . "\n";
} else {
    $bericht = feld('bericht', 6000);
    $partner = zeile('partner', 120);
    $betreff = ($typ === 'termin' ? "Beratungstermin angefragt: $name" : "Schnell-Check ausgefüllt: $name") . ($partner !== '' ? " (Partner: $partner)" : '');
    if ($partner !== '') {
        $kontakt .= "Über Partnerseite: $partner\n";
    }
    $einleitung = $typ === 'termin'
        ? "$name hat den Schnell-Check ausgefüllt und einen Beratungstermin angefragt."
        : "$name hat den Schnell-Check zur Restnutzungsdauer ausgefüllt.";
    $text = "$einleitung\n\n$kontakt\n$bericht\n\nUnverbindliche Ersteinschätzung, kein Gutachten.\n";
}

$kopf = [
    'From' => 'QuadratmeterWerte Webseite <' . ABSENDER . '>',
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => '8bit',
];

if (!mail(EMPFAENGER, mb_encode_mimeheader($betreff, 'UTF-8'), $text, $kopf)) {
    error_log('qmw mail.php: Versand fehlgeschlagen (' . $typ . ')');
    ende(500, 'Die Nachricht konnte nicht gesendet werden. Bitte schreiben Sie an ' . EMPFAENGER . '.');
}
ende(200, 'Vielen Dank, Ihre Anfrage wurde übermittelt. Wir melden uns in Kürze bei Ihnen.');
