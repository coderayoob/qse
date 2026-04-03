-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 103.212.121.63:3306
-- Generation Time: Feb 27, 2026 at 12:57 PM
-- Server version: 11.4.10-MariaDB-ubu2404
-- PHP Version: 8.1.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `a90_in001_BAV`
--

-- --------------------------------------------------------

--
-- Table structure for table `expenses`
--

CREATE TABLE `expenses` (
  `id` varchar(50) NOT NULL,
  `projectId` varchar(50) DEFAULT NULL,
  `category` varchar(100) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `amount` decimal(12,2) DEFAULT NULL,
  `date` date DEFAULT NULL,
  `vendor` varchar(255) DEFAULT NULL,
  `receiptNumber` varchar(50) DEFAULT NULL,
  `invoiceNumber` varchar(50) DEFAULT NULL,
  `status` varchar(50) DEFAULT NULL,
  `includeVAT` tinyint(1) DEFAULT NULL,
  `vatAmount` decimal(12,4) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

--
-- Dumping data for table `expenses`
--

INSERT INTO `expenses` (`id`, `projectId`, `category`, `description`, `amount`, `date`, `vendor`, `receiptNumber`, `invoiceNumber`, `status`, `includeVAT`, `vatAmount`) VALUES
('1763561946833', NULL, 'Travel', 'Petrol', 50.00, '2025-11-15', 'Aldrees', '000', '00', 'approved', 1, 6.5217),
('1763562028423', NULL, 'Travel', 'Petrol', 50.00, '2025-11-10', 'Aldrees', '000', '000', 'approved', 1, 6.5217),
('1763562177545', NULL, 'Travel', 'Petrol', 50.00, '2025-11-02', 'Aldrees', '00', '00', 'approved', 1, 6.5217),
('1763565111106', NULL, 'Other', 'Data Entry Fee - Barakath', 1000.00, '2025-08-26', 'Barakath', '000', '00', 'approved', 0, 0.0000),
('1763587453378', NULL, 'Travel', 'Petrol', 50.00, '2025-11-19', 'Aldrees', '0001', '000', 'approved', 1, 6.5217),
('1763982322351', NULL, 'Equipment', 'Laser Meter', 269.00, '2025-03-01', 'SACO', '00', '00', 'approved', 1, 35.0870),
('1763982584125', 'PROJ-WCC-009/2025', 'Maintenance', 'Cleaning materials', 36.00, '2025-03-04', 'Gulnar', '00', '00', 'approved', 1, 4.6957),
('1763982704646', NULL, 'Travel', 'Petrol', 60.00, '2025-03-05', 'Aldrees', '00', '00', 'approved', 1, 7.8261),
('1763982875255', 'PROJ-WCC-009/2025', 'Maintenance', 'Cleaning material', 10.00, '2025-03-07', '00', '00', '00', 'approved', 1, 1.3043),
('1763982940969', NULL, 'Other', 'Staff Food', 24.50, '2025-03-07', '00', '00', '00', 'approved', 1, 3.1957),
('1763983279513', 'PROJ-WCC-009/2025', 'Equipment', 'Material Purchase', 235.75, '2025-03-08', '00', '00', '00', 'approved', 1, 30.7500),
('1763983324780', 'PROJ-WCC-009/2025', 'Other', 'Wood Material', 92.00, '2025-03-08', '00', '00', '00', 'approved', 1, 12.0000),
('1763983358286', 'PROJ-WCC-009/2025', 'Other', 'Food for staff', 47.00, '2025-03-08', '00', '00', '00', 'approved', 0, 0.0000),
('1763983488054', 'PROJ-WCC-009/2025', 'Travel', 'Petrol', 50.00, '2025-03-09', '00', '00', '00', 'approved', 1, 6.5217),
('1763983523449', 'PROJ-WCC-009/2025', 'Equipment', 'Flooring and cleaning accessories', 40.00, '2025-03-09', '00', '00', '00', 'approved', 1, 5.2174),
('1763983571307', 'PROJ-WCC-002/2025', 'Other', 'Electrical Material', 579.00, '2025-03-10', '00', '00', '00', 'approved', 1, 75.5217),
('1763983684602', NULL, 'Equipment', 'Grinder Purchase', 200.00, '2025-03-10', '00', '00', '00', 'approved', 1, 26.0870),
('1763983843666', 'PROJ-WCC-009/2025', 'Travel', 'Metro', 10.00, '2025-03-12', '00', '00', '00', 'approved', 0, 0.0000),
('1763983948687', 'PROJ-WCC-009/2025', 'Travel', 'Petrol', 70.00, '2025-03-12', '00', '00', '00', 'approved', 1, 9.1304),
('1763984736580', NULL, 'Utilities', 'Cooling Sticker', 550.00, '2025-03-13', '00', '00', '00', 'approved', 0, 0.0000),
('1763985258839', 'PROJ-WCC-002/2025', 'Travel', 'Petrol', 60.00, '2025-03-19', '00', '00', '00', 'approved', 1, 7.8261),
('1763985313600', NULL, 'Travel', 'Rent A Car', 1043.00, '2025-03-20', 'Shawarmer', '00', '00', 'approved', 0, 0.0000),
('1763985473500', 'PROJ-WCC-009/2025', 'Other', 'Welding step', 200.00, '2025-03-20', '00', '00', '00', 'approved', 0, 0.0000),
('1763985665743', 'PROJ-WCC-009/2025', 'Other', 'Light connector and paint', 34.00, '2025-03-22', '00', '00', '00', 'approved', 1, 4.4348),
('1763985700619', 'PROJ-WCC-009/2025', 'Travel', 'Petrol', 60.00, '2025-03-23', '00', '00', '00', 'approved', 1, 7.8261),
('1763986062980', 'PROJ-WCC-010/2025', 'Maintenance', 'Cold Room Door', 2875.00, '2025-03-26', 'Jayesh', '00', '00', 'approved', 1, 375.0000),
('1763986107554', 'PROJ-WCC-010/2025', 'Utilities', 'Chain pulley', 2250.00, '2025-03-26', '00', '00', '00', 'approved', 1, 293.4783),
('1763986228433', 'PROJ-WCC-010/2025', 'Maintenance', 'Material - Breaker', 1725.00, '2025-03-27', '00', '00', '00', 'approved', 1, 225.0000),
('1763986723880', NULL, 'Equipment', 'Computer', 2905.00, '2025-02-22', '00', '00', '00', 'approved', 1, 378.9130),
('1763986838313', NULL, 'Travel', 'Petrol', 50.00, '2025-02-22', '00', '00', '00', 'approved', 1, 6.5217),
('1763987109758', 'PROJ-WCC-009/2025', 'Other', 'Wood', 998.20, '2025-02-23', 'Anil C/O', '00', '00', 'approved', 1, 130.2000),
('1763987156217', 'PROJ-WCC-009/2025', 'Other', 'Food Staff', 43.00, '2025-02-23', '00', '00', '00', 'approved', 1, 5.6087),
('1763987330339', 'PROJ-WCC-009/2025', 'Utilities', 'Paint Bill', 500.00, '2025-02-24', '00', '00', '00', 'approved', 1, 65.2174),
('1763987394786', NULL, 'Other', 'Car Rental', 1275.00, '2025-02-25', '00', '00', '00', 'approved', 1, 166.3043),
('1763987499960', 'PROJ-WCC-002/2025', 'Travel', 'Petrol', 50.00, '2025-02-26', '00', '00', '00', 'approved', 1, 6.5217),
('1763987543202', 'PROJ-WCC-009/2025', 'Utilities', 'Wood Payment', 500.00, '2025-02-27', '00', '00', '00', 'approved', 1, 65.2174),
('1763987652139', 'PROJ-WCC-009/2025', 'Other', 'Electrical Material', 49.00, '2025-02-28', '00', '00', '00', 'approved', 1, 6.3913),
('1763987849383', 'PROJ-WCC-010/2025', 'Other', 'Light Sample', 230.00, '2025-04-03', '00', '00', '00', 'approved', 1, 30.0000),
('1763987897424', 'PROJ-WCC-012/2025', 'Travel', 'Petrol', 50.00, '2025-04-05', '00', '00', '00', 'approved', 1, 6.5217),
('1763987948105', 'PROJ-WCC-010/2025', 'Utilities', 'Light Sample', 550.00, '2025-04-05', '00', '00', '00', 'approved', 0, 0.0000),
('1763994698001', 'PROJ-WCC-010/2025', 'Utilities', 'Light Purchase', 1435.20, '2025-04-08', '00', '00', '00', 'approved', 1, 187.2000),
('1763994794177', NULL, 'Equipment', 'Tools', 168.00, '2025-04-08', '00', '00', '00', 'approved', 1, 21.9130),
('1763994859422', 'PROJ-WCC-011/2025', 'Maintenance', 'Local Material', 90.00, '2025-04-08', '00', '00', '00', 'approved', 0, 0.0000),
('1763994907825', 'PROJ-WCC-010/2025', 'Maintenance', 'Material Local', 129.00, '2025-04-08', '00', '00', '00', 'approved', 1, 16.8261),
('1763994982785', NULL, 'Travel', 'Rent A Car', 974.15, '2025-04-08', '00', '00', '00', 'approved', 0, 0.0000),
('1763995018570', NULL, 'Equipment', 'Tools', 72.00, '2025-04-08', '00', '00', '00', 'approved', 0, 0.0000),
('1763995050280', 'PROJ-WCC-011/2025', 'Other', 'Food for Staff', 17.00, '2025-04-08', '00', '00', '00', 'approved', 0, 0.0000),
('1763995090056', 'PROJ-WCC-011/2025', 'Utilities', 'Material Local', 330.00, '2025-04-09', '00', '00', '00', 'approved', 0, 0.0000),
('1763995126164', 'PROJ-WCC-011/2025', 'Utilities', 'Material Local', 257.00, '2025-04-09', '00', '00', '00', 'approved', 0, 0.0000),
('1763995154221', 'PROJ-WCC-011/2025', 'Travel', 'Labour Taxi', 200.00, '2025-04-09', '00', '00', '00', 'approved', 0, 0.0000),
('1763995213968', 'PROJ-WCC-011/2025', 'Utilities', 'Material Local', 25.00, '2025-04-10', '00', '00', '00', 'approved', 0, 0.0000),
('1763995407462', 'PROJ-WCC-011/2025', 'Utilities', 'Material Local', 25.00, '2025-04-10', '00', '00', '00', 'approved', 0, 0.0000),
('1763995647007', 'PROJ-WCC-011/2025', 'Travel', 'Petrol', 25.00, '2025-04-11', '00', '00', '00', 'approved', 1, 3.2609),
('1763995858272', 'PROJ-WCC-010/2025', 'Travel', 'Petrol', 30.00, '2025-04-12', '00', '00', '00', 'approved', 1, 3.9130),
('1763996045331', 'PROJ-WCC-002/2025', 'Utilities', 'Local Material', 20.00, '2025-04-13', '00', '00', '00', 'approved', 1, 2.6087),
('1763996099109', 'PROJ-WCC-010/2025', 'Utilities', 'Material Purchase', 7595.00, '2025-04-13', '00', '00', '00', 'approved', 1, 990.6522),
('1763996304454', 'PROJ-WCC-002/2025', 'Other', 'Food', 40.00, '2025-04-13', '00', '00', '00', 'approved', 0, 0.0000),
('1763996546712', 'PROJ-WCC-002/2025', 'Utilities', 'Cat 6 cable - Local', 90.00, '2025-04-15', '00', '00', '00', 'approved', 0, 0.0000),
('1763996634165', NULL, 'Travel', 'Petrol', 20.00, '2025-04-15', '00', '00', '00', 'approved', 1, 2.6087),
('1763996666465', NULL, 'Travel', 'Rent A Car', 523.00, '2025-04-16', '00', '00', '00', 'approved', 0, 0.0000),
('1763996730812', 'PROJ-WCC-002/2025', 'Other', 'Food for staff', 40.00, '2025-04-16', '00', '00', '00', 'approved', 0, 0.0000),
('1763996852140', NULL, 'Travel', 'Petrol', 79.00, '2025-04-21', '00', '00', '00', 'approved', 1, 10.3043),
('1763997421221', NULL, 'Travel', 'Petrol', 50.00, '2025-04-27', '00', '00', '00', 'approved', 1, 6.5217),
('1763997453163', 'PROJ-WCC-002/2025', 'Utilities', 'Additional light', 99.00, '2025-04-27', '00', '00', '00', 'approved', 1, 12.9130),
('1763997646595', 'PROJ-WCC-002/2025', 'Other', 'Food staff', 58.00, '2025-04-27', '00', '00', '00', 'approved', 0, 0.0000),
('1763997721529', 'PROJ-WCC-002/2025', 'Utilities', 'Carpet', 1301.15, '2025-04-30', '00', '00', '00', 'approved', 1, 169.7152),
('1763997772323', NULL, 'Office Supplies', 'Zakat Payment', 245.00, '2025-04-30', 'Zatca', '00', '00', 'approved', 0, 0.0000),
('1763998718275', NULL, 'Utilities', 'Accounts and Translation', 350.00, '2025-05-01', '00', '00', '00', 'approved', 0, 0.0000),
('1763998805177', 'PROJ-WCC-002/2025', 'Utilities', 'Cleaning material', 36.00, '2025-05-02', '00', '00', '00', 'approved', 1, 4.6957),
('1763998856247', NULL, 'Travel', 'Petrol', 50.00, '2025-05-02', '00', '00', '00', 'approved', 1, 6.5217),
('1763998928150', 'PROJ-WCC-002/2025', 'Utilities', 'Smoke Detector', 270.00, '2025-05-03', '00', '00', '00', 'approved', 0, 0.0000),
('1763999075245', 'PROJ-WCC-002/2025', 'Office Supplies', 'TV for office', 5218.00, '2025-05-03', '00', '00', '00', 'approved', 1, 680.6087),
('1763999195939', 'PROJ-WCC-002/2025', 'Utilities', 'Kitchen Sink', 85.00, '2025-05-05', '00', '00', '0', 'approved', 0, 0.0000),
('1763999262390', NULL, 'Travel', 'Petrol', 50.00, '2025-05-06', '00', '00', '00', 'approved', 1, 6.5217),
('1763999297584', 'PROJ-WCC-002/2025', 'Office Supplies', 'TV bracket', 190.00, '2025-05-07', '00', '00', '00', 'approved', 1, 24.7826),
('1764054454677', 'PROJ-WCC-010/2025', 'Utilities', 'Electrical material', 28.00, '2025-05-07', '00', '00', '00', 'approved', 1, 3.6522),
('1764054490012', 'PROJ-WCC-010/2025', 'Maintenance', 'Laith Hole', 40.00, '2025-05-08', '00', '00', '00', 'approved', 0, 0.0000),
('1764054622382', 'PROJ-WCC-002/2025', 'Office Supplies', 'Painting tool', 10.00, '2025-05-10', '00', '00', '00', 'approved', 0, 0.0000),
('1764054654572', NULL, 'Travel', 'Petrol', 50.00, '2025-05-12', '00', '000', '00', 'approved', 1, 6.5217),
('1764054689206', 'PROJ-WCC-002/2025', 'Utilities', 'Tile skirting', 128.00, '2025-05-13', '0', '00', '0', 'approved', 1, 16.6957),
('1764054742120', 'PROJ-WCC-007/2025', 'Utilities', 'Material for BTU meter', 158.00, '2025-05-13', '00', '00', '00', 'approved', 1, 20.6087),
('1764054786192', 'PROJ-WCC-007/2025', 'Equipment', 'Tools', 50.00, '2025-05-13', '00', '00', '00', 'approved', 1, 6.5217),
('1764055055021', NULL, 'Travel', 'Petrol', 50.00, '2025-05-14', '00', '00', '00', 'approved', 1, 6.5217),
('1764055110895', 'PROJ-WCC-007/2025', 'Utilities', 'Material', 40.00, '2025-05-14', '00', '00', '00', 'approved', 1, 5.2174),
('1764055199182', 'PROJ-WCC-007/2025', 'Utilities', 'Material', 50.00, '2025-05-14', '00', '00', '00', 'approved', 1, 6.5217),
('1764055261732', 'PROJ-WCC-007/2025', 'Utilities', 'Additional Tools', 85.00, '2025-05-14', '00', '00', '00', 'approved', 1, 11.0870),
('1764056168394', NULL, 'Travel', 'Petrol', 50.00, '2025-05-22', '00', '00', '00', 'approved', 1, 6.5217),
('1764056256288', 'PROJ-WCC-002/2025', 'Utilities', 'Washbasin accessories', 157.00, '2025-05-22', '00', '00', '00', 'approved', 1, 20.4783),
('1764056309416', 'PROJ-WCC-002/2025', 'Utilities', 'Electrical', 60.00, '2025-05-27', '00', '00', '00', 'approved', 1, 7.8261),
('1764056447681', 'PROJ-WCC-002/2025', 'Utilities', 'Door Sensor', 70.00, '2025-05-22', '00', '00', '00', 'approved', 1, 9.1304),
('1764056477575', NULL, 'Travel', 'Petrol', 50.00, '2025-05-24', '00', '00', '00', 'approved', 1, 6.5217),
('1764056514326', 'PROJ-WCC-002/2025', 'Utilities', 'Phone upgrading', 330.00, '2025-05-24', '00', '00', '00', 'approved', 1, 43.0435),
('1764056589105', 'PROJ-WCC-002/2025', 'Utilities', 'Silicon', 10.00, '2025-05-24', '00', '00', '00', 'approved', 0, 0.0000),
('1764056761173', NULL, 'Travel', 'Petrol', 50.00, '2025-06-03', '00', '00', '00', 'approved', 1, 6.5217),
('1764056813490', 'PROJ-WCC-002/2025', 'Utilities', 'Material', 22.00, '2025-06-03', '00', '00', '00', 'approved', 1, 2.8696),
('1764056945919', NULL, 'Other', 'Staff food', 66.00, '2025-06-09', '00', '00', '00', 'approved', 1, 8.6087),
('1764056983204', NULL, 'Travel', 'Car Insurance', 1574.32, '2025-06-11', '00', '00', '00', 'approved', 1, 205.3461),
('1764057018634', 'PROJ-WCC-002/2025', 'Utilities', 'Carpet', 390.00, '2025-06-14', '00', '00', '00', 'approved', 1, 50.8696),
('1764057071371', NULL, 'Travel', 'Petrol', 60.00, '2025-06-21', '00', '00', '00', 'approved', 1, 7.8261),
('1764066639633', NULL, 'Travel', 'Petrol', 60.00, '2025-06-14', '00', '00', '00', 'approved', 1, 7.8261),
('1764066703052', 'PROJ-WCC-013/2025', 'Utilities', 'Material - Calm Spa', 184.00, '2025-06-21', '00', '00', '00', 'approved', 0, 0.0000),
('1764066907555', 'PROJ-WCC-007/2025', 'Utilities', 'BTU meter cables', 476.00, '2025-06-27', '00', '00', '00', 'approved', 1, 62.0870),
('1764066933702', NULL, 'Travel', 'Petrol', 60.00, '2025-06-27', '00', '00', '00', 'approved', 1, 7.8261),
('1764067039762', NULL, 'Travel', 'Petrol', 40.00, '2025-07-01', '00', '00', '00', 'approved', 1, 5.2174),
('1764067130061', NULL, 'Other', 'Food with Client', 77.00, '2025-07-16', '00', '00', '00', 'approved', 1, 10.0435),
('1764067164586', NULL, 'Travel', 'Car inspection', 115.00, '2025-07-16', '00', '00', '0', 'approved', 1, 15.0000),
('1764067188621', NULL, 'Travel', 'Petrol', 50.00, '2025-07-17', '00', '00', '00', 'approved', 1, 6.5217),
('1764067388362', NULL, 'Maintenance', 'Zakat Second Quarter', 3142.97, '2025-07-21', '00', '00', '00', 'approved', 0, 0.0000),
('1764067482441', 'PROJ-WCC-007/2025', 'Utilities', 'BTU meter accessories', 231.08, '2025-07-21', '00', '00', '00', 'approved', 0, 0.0000),
('1764067508011', NULL, 'Travel', 'Petrol', 60.00, '2025-07-22', '00', '00', '00', 'approved', 1, 7.8261),
('1764067541670', 'PROJ-WCC-002/2025', 'Office Supplies', 'Sticker for office', 177.00, '2025-07-24', '00', '00', '00', 'approved', 1, 23.0870),
('1764067674658', NULL, 'Travel', 'Petrol', 50.00, '2025-07-26', '00', '00', '00', 'approved', 1, 6.5217),
('1764067822321', 'PROJ-WCC-002/2025', 'Utilities', 'Door Closer installation', 200.00, '2025-07-27', '00', '00', '00', 'approved', 0, 0.0000),
('1764067944685', NULL, 'Travel', 'Petrol', 50.00, '2025-07-29', '00', '00', '00', 'approved', 1, 6.5217),
('1764068151357', NULL, 'Travel', 'Petrol', 50.00, '2025-08-02', '00', '00', '00', 'approved', 1, 6.5217),
('1764068194411', 'PROJ-WCC-004/2025', 'Other', 'Staff food for site', 47.00, '2025-08-03', '00', '00', '00', 'approved', 1, 6.1304),
('1764068304740', 'PROJ-WCC-007/2025', 'Utilities', 'BTU meter controller', 165.00, '2025-08-04', '00', '00', '00', 'approved', 1, 21.5217),
('1764068513050', NULL, 'Travel', 'Petrol', 50.00, '2025-08-05', '00', '00', '00', 'approved', 1, 6.5217),
('1764068586114', 'PROJ-WCC-001/2025', 'Other', 'Food', 11.00, '2025-08-05', '00', '00', '00', 'approved', 0, 0.0000),
('1764068957007', 'PROJ-WCC-004/2025', 'Other', 'Food for staff on site', 47.00, '2025-08-09', '00', '00', '00', 'approved', 1, 6.1304),
('1764134321071', 'PROJ-WCC-004/2025', 'Other', 'Staff Food', 51.00, '2025-08-19', '00', '00', '00', 'approved', 1, 6.6522),
('1764134355874', 'PROJ-WCC-004/2025', 'Travel', 'Petrol', 50.00, '2025-08-19', '00', '00', '00', 'approved', 1, 6.5217),
('1764134437345', 'PROJ-WCC-004/2025', 'Other', 'Food staff', 30.00, '2025-08-20', '00', '00', '00', 'approved', 1, 3.9130),
('1764138847983', 'PROJ-WCC-022/2025', 'Equipment', 'Door closer', 30.00, '2025-11-24', '0', '0', '0', 'approved', 1, 3.9130),
('1765872154367', '', 'Office Supplies', 'Insurance', 400.98, '2025-12-14', '00', '00', '00', 'approved', 1, 52.3017),
('1765872177129', '', 'Travel', 'Petrol', 50.00, '2025-12-04', '00', '00', '00', 'approved', 1, 6.5217),
('1765872260074', '', 'Office Supplies', 'Data Entry - Barakath Sep, Oct, Nov', 600.00, '2025-12-04', '00', '00', '00', 'approved', 0, 0.0000),
('1765872290884', '', 'Office Supplies', 'Gosi', 83.20, '2025-12-02', '00', '00', '00', 'approved', 0, 0.0000),
('1765872363774', '', 'Travel', 'Petrol', 50.00, '2025-11-26', '00', '00', '00', 'approved', 1, 6.5217),
('1765872459774', '', 'Office Supplies', 'Trade License Renewal', 2124.74, '2025-11-26', '00', '00', '00', 'approved', 1, 277.1400),
('1765872501413', '', 'Office Supplies', 'Gosi - Payment', 161.60, '2025-11-26', '00', '00', '00', 'approved', 1, 21.0783),
('1765872539056', '', 'Office Supplies', 'VAT 3rd Quarter', 12302.27, '2025-11-26', 'Zatka', '00', '00', 'approved', 1, 1604.6439);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `expenses`
--
ALTER TABLE `expenses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `projectId` (`projectId`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `expenses`
--
ALTER TABLE `expenses`
  ADD CONSTRAINT `expenses_ibfk_1` FOREIGN KEY (`projectId`) REFERENCES `projects` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
