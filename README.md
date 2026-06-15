# Telegram PIN Blaster Helper Dashboard

Telegram PIN Blaster is a local web-based dashboard application designed to help administrators quickly and personally send credential information (PIN access) to employees via Telegram. This application automatically reads data from Google Sheets, processes message variables dynamically, and tracks delivery status.

---

## 🚀 Key Features

1. **Google Sheets CSV Integration**: Directly sync data using the CSV export link of Google Sheets.
2. **Dynamic Templating**: Support for drafting messages with automatic placeholders:
   * `{Nama}`: Employee's full name.
   * `{Division}`: Employee's division.
   * `{Role}`: Employee's job title/position.
   * `{PIN}`: Unique PIN access code.
   * `{Sapaan}`: Respectful greeting for leaders (`Bapak `/`Ibu `) based on gender, or empty `""` for regular staff.
   * `{Pronoun}`: Sentence pronouns (`Bapak`/`Ibu`/`Anda` for leaders, and `kamu` for other employees).
3. **Automatic Greeting & Pronoun Detection**:
   * Determines formal greetings and pronouns (`Bapak` / `Ibu`) for senior leadership levels (*President*, *Chief*, *Associate Chief*).
   * Analyzes the **Jenis Kelamin** (Gender) column (L/P) to adjust gender-specific greetings automatically.
   * Uses casual pronouns (`kamu`) for roles outside the leadership category to keep the communication friendly and natural.
4. **Interactive Live Preview**: A dynamic dropdown selector to preview the final drafted message for each employee before sending.
5. **Delivery Status Tracker**:
   * Delivery status (*Sent* or *Pending*) is saved locally in the browser using `localStorage`.
   * Real-time progress bar indicator and delivery statistics updated on the dashboard.
6. **Smart Delivery Mechanism**:
   * **Using Telegram Username**: Instantly opens the Telegram app and automatically fills the message in the corresponding chat window.
   * **Using Phone Number**: Copies the message to the clipboard automatically and displays an instruction modal along with a Telegram chat link.

---

## 🛠️ System Requirements

* **Node.js** (version 12 or above recommended) to run the local helper server.
* Modern web browser (Chrome, Edge, Firefox, Safari).

---

## 📦 How to Run the Application

1. Open a terminal/command prompt in this project directory.
2. Run the helper server command:
   ```bash
   node start.js
   ```
3. The application will run on port `3889` and automatically open your browser to:
   ```text
   http://localhost:3889
   ```

---

## 📊 Data Source Format (Google Sheets)

To ensure the application can read the data correctly, create a table in Google Sheets with the following header columns in the first row (column names are case-insensitive):

| Column Name (Header) | Description | Example Value |
| :--- | :--- | :--- |
| **Nama Karyawan** | Full name of the recipient | Budi Santoso |
| **Profile URL** | Telegram username (starting with `@` or t.me) | `@username` or `-` |
| **Phone Number** | Telegram registered phone number (optional) | `+6285697776xxx` |
| **Division** | Employee's division name | Software Engineering |
| **Role** | Job position level | Staff, President, Chief, Head |
| **PIN Access** | Unique PIN for the dashboard | `1024` |
| **Jenis Kelamin** | Gender code for greetings | `L` (Male) or `P` (Female) |

### Steps to Publish the Sheet:
1. Click the **Share** button in your Google Sheets.
2. Change the general access to **"Anyone with the link can view"**.
3. Copy the CSV export URL of your spreadsheet. The URL format is generally:
   `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/gviz/tq?tqx=out:csv&gid=GID_TAB`
4. Enter this URL into the **Konfigurasi Sumber Data** (Data Source Configuration) input field in the application.

---

## 📝 Example Message Template

You can copy the following template into the template editor on the dashboard:

```text
Halo {Sapaan}{Nama} 👋🏻,

Berikut adalah informasi akses {Pronoun} untuk **Commitment Progress Dashboard**:

🔐 **PIN Access**: ||{PIN}||
🌐 **Dashboard**: (URL dashboard)

PIN Access bersifat pribadi dan unik untuk setiap digimer. Mohon **simpan dengan baik dan tidak membagikannya kepada pihak lain** untuk menjaga keamanan data {Pronoun}. 

Jika mengalami kendala, silakan menghubungi panitia. 

Terima kasih!
```
