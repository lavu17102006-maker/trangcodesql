CREATE DATABASE IF NOT EXISTS trang
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE trang;

CREATE TABLE nghe_si (
  id INT PRIMARY KEY,
  ten VARCHAR(255) NOT NULL,
  quoc_gia VARCHAR(100),
  nam_hoat_dong INT
);

CREATE TABLE album (
  id INT PRIMARY KEY,
  ten VARCHAR(255) NOT NULL,
  nghe_si_id INT,
  nam_phat_hanh INT,
  the_loai VARCHAR(100),
  FOREIGN KEY (nghe_si_id) REFERENCES nghe_si(id)
);

CREATE TABLE bai_hat (
  id INT PRIMARY KEY,
  ten VARCHAR(255) NOT NULL,
  album_id INT,
  thoi_luong_giay INT,
  luot_nghe BIGINT DEFAULT 0,
  FOREIGN KEY (album_id) REFERENCES album(id)
);

CREATE TABLE playlist (
  id INT PRIMARY KEY,
  ten VARCHAR(255) NOT NULL,
  mo_ta TEXT
);

CREATE TABLE playlist_bai_hat (
  playlist_id INT,
  bai_hat_id INT,
  thu_tu INT,
  PRIMARY KEY (playlist_id, bai_hat_id),
  FOREIGN KEY (playlist_id) REFERENCES playlist(id),
  FOREIGN KEY (bai_hat_id) REFERENCES bai_hat(id)
);

INSERT INTO nghe_si (id, ten, quoc_gia, nam_hoat_dong) VALUES
  (1, 'Vũ.', 'Việt Nam', 2016),
  (2, 'Hà Anh Tuấn', 'Việt Nam', 2006),
  (3, 'Mỹ Anh', 'Việt Nam', 2020),
  (4, 'Da LAB', 'Việt Nam', 2007),
  (5, 'Ngọt', 'Việt Nam', 2013);

INSERT INTO album (id, ten, nghe_si_id, nam_phat_hanh, the_loai) VALUES
  (1, 'Bảo tàng của nuối tiếc', 1, 2023, 'Indie pop'),
  (2, 'Portraits', 2, 2020, 'Pop'),
  (3, 'Em', 3, 2022, 'R&B'),
  (4, 'Một nhà', 4, 2015, 'Hip-hop'),
  (5, '3', 5, 2019, 'Indie rock');

INSERT INTO bai_hat (id, ten, album_id, thoi_luong_giay, luot_nghe) VALUES
  (1, 'Bước qua mùa cô đơn', 1, 265, 1842500),
  (2, 'Bước qua nhau', 1, 242, 3120800),
  (3, 'Tháng tư là lời nói dối của em', 2, 298, 5264100),
  (4, 'Cô gái và cây dương cầm', 2, 281, 2140300),
  (5, 'Yên', 3, 219, 897400),
  (6, 'Real Love', 3, 194, 1236800),
  (7, 'Một nhà', 4, 238, 6489200),
  (8, 'Thanh xuân', 4, 252, 4021500),
  (9, 'Em dạo này', 5, 232, 3587400),
  (10, 'Cho tôi đi theo', 5, 207, 1765300);

INSERT INTO playlist (id, ten, mo_ta) VALUES
  (1, 'Nhạc Việt ngày mưa', 'Giai điệu cho một chiều chậm'),
  (2, 'Indie Việt', 'Những thanh âm độc lập');

INSERT INTO playlist_bai_hat (playlist_id, bai_hat_id, thu_tu) VALUES
  (1, 1, 1), (1, 3, 2), (1, 5, 3), (1, 9, 4),
  (2, 1, 1), (2, 2, 2), (2, 9, 3), (2, 10, 4);
