// Dibuat oleh "npm run sync-api". Jangan disunting manual.
export interface paths {
    "/api/v1/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getStatus"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/candles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getCandles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/trades": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getTrades"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ticks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getTicks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getEvents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/trace": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Langkah yang dikerjakan bot beberapa menit terakhir, terlama lebih dulu. */
        get: operations["getTrace"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/equity": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getEquity"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/account": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Saldo akun Indodax sungguhan selama bot simulasi. Dibaca tiap menit dan tidak dipakai untuk trading. */
        get: operations["getAccount"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/agent": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Rapor agen reinforcement learning. Semua angka dari keputusan yang dibuat sebelum candle-nya dipelajari. */
        get: operations["getAgent"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/outlook": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Peringkat koin menurut perkiraan peluang untungnya. Hanya menentukan urutan beli koin utama; tidak pernah memicu beli atau jual. */
        get: operations["getOutlook"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/scan": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Penilaian semua koin rupiah dengan strategi bot. Pemindaian pertama butuh belasan menit. */
        get: operations["getScan"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/recommendation": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Saran per koin untuk rupiah di akun Indodax, dengan perhitungan yang sama seperti mode live. Tidak pernah mengirim order. */
        get: operations["getRecommendation"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/mode": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getMode"];
        put?: never;
        /** @description Mengganti mode. Setelah diterima, API berhenti sebentar sampai siklus berjalan selesai dan mode baru mulai. Mode live butuh API key yang bisa trading dan kalimat konfirmasi yang diketik pengguna. */
        post: operations["changeMode"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/entries/pause": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Menghentikan pembelian baru dan membatalkan limit buy. TP/SL tetap berjalan. */
        post: operations["pauseEntries"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/entries/resume": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["resumeEntries"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Status: {
            /**
             * @description watch: menilai tanpa membeli, memakai catatan simulasi
             * @enum {string}
             */
            mode: "watch" | "paper" | "live";
            /** Format: date-time */
            started_at: string;
            timeframe_minutes: number;
            paused: boolean;
            /** @description Batas rugi harian tercapai */
            halted: boolean;
            idr_free: number;
            /** @description Tertahan di order beli */
            idr_held: number;
            /** @description IDR ditambah nilai posisi milik bot */
            equity: number;
            /** @description Saldo setiap aset, IDR dulu; kosong sebelum saldo terbaca */
            wallet: components["schemas"]["Asset"][];
            /** @description Modal terbesar yang boleh masuk ke satu koin */
            slot: number;
            cycle: components["schemas"]["Cycle"];
            day: components["schemas"]["Day"];
            pairs: components["schemas"]["PairStatus"][];
        };
        Account: {
            /**
             * @description off = API key belum diisi; live = bot live, saldonya ada di status; error = assets adalah bacaan terakhir yang berhasil
             * @enum {string}
             */
            state: "off" | "live" | "loading" | "ok" | "error";
            /** @description Kosong bila tidak ada masalah */
            error: string;
            /**
             * Format: date-time
             * @description Tahun 0001 bila belum pernah berhasil
             */
            updated_at: string;
            /** @description IDR dulu, lalu menurut nilai */
            assets: components["schemas"]["AccountAsset"][];
        };
        ModeInfo: {
            /** @enum {string} */
            mode: "watch" | "paper" | "live";
            /** @description Mode tujuan selama pergantian; kosong bila tidak sedang berganti */
            next: string;
            /** @description Alasan mode live belum bisa dipilih; kosong bila bisa */
            live_block: string;
            /** @description Kalimat yang harus diketik untuk mode live */
            phrase: string;
            /** @description Kegagalan pergantian terakhir */
            error: string;
        };
        OutlookBoard: {
            enabled: boolean;
            /**
             * Format: date-time
             * @description Tahun 1 bila layanan belum pernah menjawab
             */
            updated_at: string;
            error: string;
            /** @description Persen biaya beli dan jual yang harus dilampaui agar disebut untung */
            cost: number;
            lessons: number;
            /** @description Rapor tiap jangka waktu */
            horizons: components["schemas"]["Record"][];
            /** @description Dari skor tertinggi */
            coins: components["schemas"]["OutlookCoin"][];
        };
        OutlookCoin: {
            pair: string;
            /** @description Koin utama */
            core: boolean;
            /** @description Peluang untung dikurangi peluang rugi dalam 1 hari */
            score: number | null;
            /** @description Dari jangka waktu terpendek */
            outlook: components["schemas"]["Chance"][];
        };
        Chance: {
            horizon: string;
            /** @description Peluang naik melebihi biaya */
            gain: number;
            /** @description Peluang bergerak lebih kecil dari biaya */
            flat: number;
            /** @description Peluang turun melebihi biaya */
            loss: number;
            /** @description 0 = hanya rata-rata kejadian, 1 = sepenuhnya perkiraan model */
            trust: number;
        };
        Record: {
            horizon: string;
            samples: number;
            /** @description Persen lebih baik dari menebak rata-rata; negatif berarti lebih buruk */
            skill: number;
            /** @description Kemampuan membedakan naik dan turun; 0.5 = tebakan acak */
            direction: number;
            /** @description Sepersepuluh peluang untung tertinggi: rata-rata yang diucapkan, persen */
            said: number;
            /** @description Yang benar-benar terjadi pada kelompok itu dalam persen */
            happened: number;
            proven: boolean;
        };
        Scan: {
            /**
             * @description trade: bot boleh membeli koin yang lolos; watch: hanya ditampilkan
             * @enum {string}
             */
            mode: "trade" | "watch" | "off";
            /** @description Jumlah koin rupiah di bursa */
            total: number;
            scanned: number;
            /** Format: date-time */
            updated_at: string;
            /** @description Koin yang sudah dinilai, dari yang paling ramai */
            coins: components["schemas"]["Coin"][];
        };
        Coin: {
            pair: string;
            last: number;
            /** @description Median rupiah per hari selama 30 hari */
            volume: number;
            /** @description Persen selisih harga jual dan beli */
            spread: number;
            /** @description Jarak stop loss dari harga dalam persen */
            stop_pct: number;
            /** @description Persen yang masih harus naik ke batas beli; negatif berarti sudah di atasnya */
            gap: number;
            /** @enum {string} */
            action: "buy" | "sell" | "wait";
            /** @description Boleh dibeli bot bila sinyal beli muncul */
            eligible: boolean;
            /** @description Alasan tidak boleh dibeli */
            reason: string;
        };
        Recommendation: {
            /**
             * @description Keadaan pembacaan saldo
             * @enum {string}
             */
            state: "off" | "live" | "loading" | "ok" | "error";
            /** Format: date-time */
            updated_at: string;
            /** @description Seluruh rupiah di akun; koin pribadi tidak dihitung */
            capital: number;
            free: number;
            /** @description Jatah terbesar per koin */
            slot: number;
            /** @description Modal terkecil untuk satu pembelian */
            min_capital: number;
            /** @description Jumlah koin yang bisa dipegang sekaligus dengan modal ini */
            fits: number;
            /** @description Kosong sebelum saldo terbaca */
            items: components["schemas"]["Suggestion"][];
        };
        Suggestion: {
            pair: string;
            /** @enum {string} */
            action: "buy" | "sell" | "hold" | "wait";
            reason: string;
            /** @description Rupiah yang disarankan; untuk wait, perkiraan bila sinyal muncul pada harga sekarang (0 = tidak bisa dibeli) */
            amount: number;
            qty: number;
            /** @description Harga stop loss; untuk hold, batas jual strategi */
            stop: number;
            /** @description Perkiraan rugi bila stop loss kena */
            loss: number;
            /** @description Nilai koin ini yang sudah ada di akun */
            owned: number;
        };
        AccountAsset: {
            /** @example btc */
            asset: string;
            free: number;
            /** @description Tertahan order terbuka */
            held: number;
            /** @description Harga dalam IDR; 0 bila tidak diketahui */
            price: number;
        };
        Asset: {
            /** @example btc */
            asset: string;
            free: number;
            /** @description Tertahan order terbuka */
            held: number;
            /** @description Bagian yang dibeli bot; selebihnya tidak pernah disentuh bot */
            bot: number;
            /** @description Harga dalam IDR; 0 bila bot tidak memantau koin ini */
            price: number;
        };
        /** @description Putaran pemeriksaan terakhir */
        Cycle: {
            /** Format: int64 */
            count: number;
            /** Format: date-time */
            finished_at: string;
            /** Format: int64 */
            duration_ms: number;
            /**
             * Format: int64
             * @description Jarak antar siklus
             */
            interval_ms: number;
        };
        Step: {
            /** Format: int64 */
            seq: number;
            /** Format: date-time */
            time: string;
            /** @description Kosong bila menyangkut seluruh bot */
            pair: string;
            /** @enum {string} */
            stage: "price" | "candle" | "order" | "guard" | "model" | "decide" | "balance" | "cycle" | "error";
            message: string;
        };
        Trace: {
            /**
             * Format: int64
             * @description Nomor langkah terbaru
             */
            last: number;
            steps: components["schemas"]["Step"][];
        };
        /** @description Hasil terealisasi hari ini (WIB) */
        Day: {
            /** @description Kosong sebelum siklus pertama berhasil */
            date: string;
            start_equity: number;
            realized: number;
        };
        PairStatus: {
            pair: string;
            /** @description 0 sebelum harga pertama diterima */
            last: number;
            bid: number;
            ask: number;
            high_24h: number;
            low_24h: number;
            signal: components["schemas"]["Signal"];
            /** @description Prediksi deep learning untuk candle terakhir; null bila tidak tersedia */
            advice: components["schemas"]["Advice"] | null;
            /**
             * @description Penentu signal.action: strategi tren, agen, atau masih menunggu agen
             * @enum {string}
             */
            decider: "trend" | "agent" | "pending";
            /** @description Keputusan agen untuk candle terakhir; null bila tidak tersedia */
            decision: components["schemas"]["Decision"] | null;
            position: components["schemas"]["Position"] | null;
            entries: components["schemas"]["Entry"][];
            /** @description Market sell sedang diproses */
            exiting: boolean;
            /** @description Alasan sinyal beli tidak dijalankan */
            note: string;
            /**
             * Format: date-time
             * @description Siklus sukses terakhir; tahun 0001 bila belum ada
             */
            updated_at: string;
            /** @description Kosong bila siklus terakhir sukses */
            error: string;
        };
        Signal: {
            /** @enum {string} */
            action: "wait" | "buy" | "sell";
            /** @description false bila candle belum cukup atau basi */
            ready: boolean;
            /**
             * Format: date-time
             * @description Awal candle yang dinilai
             */
            candle_time: string;
            close: number;
            /** @description Tutup di atas harga ini berarti tembus ke atas */
            breakout: number;
            /** @description Tutup di bawah harga ini berarti tren berakhir */
            exit_level: number;
            /** @description Rata-rata 1200 candle */
            trend: number;
            /** @description Rentang gerak rata-rata per candle */
            atr: number;
        };
        Advice: {
            /** Format: date-time */
            candle_time: string;
            /** @description Peluang harga naik dalam 7 hari, 0 sampai 1. Belum terbukti akurat; hanya informasi */
            prob_up: number;
            /** @description Perkiraan volatilitas 7 hari ke depan dibanding sekarang; 1,2 berarti 20% lebih bergejolak */
            vol_change: number;
            /** @description Pengali ukuran posisi, 0,5 sampai 1. Hanya dipakai bila DL_SIZING=true */
            scale: number;
            version: string;
        };
        Decision: {
            /** Format: date-time */
            candle_time: string;
            /** @description Membeli bila belum punya */
            enter: boolean;
            /** @description Tetap memegang bila sudah punya */
            stay: boolean;
            /** @description Perkiraan kelebihan nilai memegang koin dibanding tidak */
            edge: number;
            /** @description Dibeli bila edge di atas ini */
            buy_above: number;
            /** @description Dijual bila edge di bawah ini */
            sell_below: number;
            /** @description Porsi anggota agen yang ingin membeli, 0 sampai 1 */
            votes: number;
            /** @description Porsi anggota agen yang ingin tetap memegang, 0 sampai 1 */
            votes_stay: number;
            /** @description Pengamatan yang paling berpengaruh */
            factors: components["schemas"]["Factor"][];
            /** @description Jumlah pelajaran sejak pelatihan awal */
            lessons: number;
            /** @description Lulus syarat untuk memutuskan di mode live */
            approved: boolean;
        };
        Factor: {
            name: string;
            /** @description Dalam persen; positif mendorong memegang koin */
            effect: number;
        };
        Agent: {
            /** @enum {string} */
            mode: "decide" | "watch" | "off";
            /** @description Keputusan agen sedang dijalankan bot */
            deciding: boolean;
            /** @description Setiap pembelian butuh persetujuan agen, juga bila sinyalnya dari strategi tren */
            consent?: boolean;
            /** @description Lulus syarat untuk memutuskan di mode live */
            approved: boolean;
            lessons: number;
            /** Format: date-time */
            learned_until: string;
            /** Format: date-time */
            next_lesson: string;
            error: string;
            years: components["schemas"]["AgentVersus"][];
            /** @description Dua tahun terakhir; null bila catatannya kurang */
            recent: components["schemas"]["AgentVersus"] | null;
            /** @description Nilai modal 1 sejak awal catatan */
            curve: components["schemas"]["AgentPoint"][];
        };
        AgentVersus: {
            year: string;
            agent: components["schemas"]["AgentScore"];
            trend: components["schemas"]["AgentScore"];
        };
        AgentScore: {
            /** @description Persen */
            return: number;
            /** @description Penurunan terdalam dalam persen */
            drawdown: number;
            sharpe: number;
            trades: number;
        };
        AgentPoint: {
            /** Format: int64 */
            time: number;
            agent: number;
            trend: number;
        };
        Position: {
            qty: number;
            /** @description Harga beli rata-rata */
            entry: number;
            cost: number;
            /** @description 0 bila nonaktif */
            take_profit: number;
            stop_loss: number;
            /** @description Belum terealisasi */
            pnl: number;
            pnl_pct: number;
            /** Format: date-time */
            opened_at: string;
        };
        Entry: {
            price: number;
            qty: number;
            filled_qty: number;
            /** Format: date-time */
            created_at: string;
        };
        Candle: {
            /**
             * Format: int64
             * @description Detik Unix awal candle
             */
            time: number;
            open: number;
            high: number;
            low: number;
            close: number;
            volume: number;
        };
        Tick: {
            /**
             * Format: int64
             * @description Detik Unix
             */
            time: number;
            price: number;
        };
        Event: {
            /** Format: date-time */
            time: string;
            /** @description Kosong bila menyangkut seluruh bot */
            pair: string;
            /** @enum {string} */
            kind: "scan" | "order" | "buy" | "sell" | "info" | "warn";
            message: string;
        };
        EquityPoint: {
            /**
             * Format: int64
             * @description Detik Unix
             */
            time: number;
            equity: number;
        };
        TradeList: {
            total: number;
            wins: number;
            pnl: number;
            trades: components["schemas"]["Trade"][];
        };
        Trade: {
            id: string;
            pair: string;
            /** Format: date-time */
            opened_at: string;
            /** Format: date-time */
            closed_at: string;
            entry: number;
            exit: number;
            qty: number;
            /** @description Setelah biaya */
            pnl: number;
            pnl_pct: number;
            /** @enum {string} */
            reason: "take_profit" | "stop_loss" | "trend_exit";
            /** @description Harga jual memakai perkiraan karena bursa tidak melaporkannya */
            estimated: boolean;
        };
    };
    responses: {
        /** @description Permintaan gagal */
        Error: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    error: string;
                };
            };
        };
        /** @description Keadaan mode */
        Mode: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ModeInfo"];
            };
        };
        /** @description Keadaan jeda terbaru */
        Paused: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    paused: boolean;
                };
            };
        };
    };
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getHealth: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Bot berjalan */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        status: string;
                    };
                };
            };
        };
    };
    getStatus: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Keadaan bot */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Status"];
                };
            };
            401: components["responses"]["Error"];
        };
    };
    getCandles: {
        parameters: {
            query: {
                /** @example btc_idr */
                pair: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Candle yang sudah tutup, terlama lebih dulu */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Candle"][];
                };
            };
            401: components["responses"]["Error"];
            404: components["responses"]["Error"];
        };
    };
    getTrades: {
        parameters: {
            query?: {
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Ringkasan seluruh riwayat dan trade terbaru */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TradeList"];
                };
            };
            400: components["responses"]["Error"];
            401: components["responses"]["Error"];
        };
    };
    getTicks: {
        parameters: {
            query: {
                /** @example btc_idr */
                pair: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Harga yang dibaca bot sekitar satu jam terakhir, terlama lebih dulu */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Tick"][];
                };
            };
            401: components["responses"]["Error"];
            404: components["responses"]["Error"];
        };
    };
    getEvents: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Kejadian sejak bot berjalan (maksimal 200), terbaru lebih dulu */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Event"][];
                };
            };
            401: components["responses"]["Error"];
        };
    };
    getTrace: {
        parameters: {
            query?: {
                /** @description Hanya langkah setelah nomor ini */
                after?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Langkah baru */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Trace"];
                };
            };
            400: components["responses"]["Error"];
            401: components["responses"]["Error"];
        };
    };
    getEquity: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Riwayat ekuitas hingga 90 hari (maksimal 1000 titik), terlama lebih dulu */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EquityPoint"][];
                };
            };
            401: components["responses"]["Error"];
        };
    };
    getAccount: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Hasil pembacaan terakhir */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Account"];
                };
            };
            401: components["responses"]["Error"];
        };
    };
    getAgent: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Rapor terakhir */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Agent"];
                };
            };
            401: components["responses"]["Error"];
        };
    };
    getOutlook: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Peringkat terakhir */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OutlookBoard"];
                };
            };
            401: components["responses"]["Error"];
        };
    };
    getScan: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Hasil terakhir */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Scan"];
                };
            };
            401: components["responses"]["Error"];
        };
    };
    getRecommendation: {
        parameters: {
            query?: {
                /** @description Rupiah yang ingin dibagi, menggantikan saldo akun. Koin yang sudah dimiliki tidak dihitung */
                amount?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Saran terbaru */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Recommendation"];
                };
            };
            400: components["responses"]["Error"];
            401: components["responses"]["Error"];
        };
    };
    getMode: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Mode"];
            401: components["responses"]["Error"];
        };
    };
    changeMode: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    mode: "watch" | "paper" | "live";
                    /** @description Isi field phrase; hanya untuk mode live */
                    confirm?: string;
                };
            };
        };
        responses: {
            200: components["responses"]["Mode"];
            401: components["responses"]["Error"];
            409: components["responses"]["Error"];
        };
    };
    pauseEntries: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Paused"];
            401: components["responses"]["Error"];
        };
    };
    resumeEntries: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Paused"];
            401: components["responses"]["Error"];
        };
    };
}
