-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 103.212.121.63:3306
-- Generation Time: Feb 26, 2026 at 07:34 PM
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
-- Table structure for table `subcontractor_payments`
--

CREATE TABLE `subcontractor_payments` (
  `id` varchar(50) NOT NULL,
  `subcontractor_id` varchar(50) DEFAULT NULL,
  `project_id` varchar(50) DEFAULT NULL,
  `amount` decimal(14,2) DEFAULT NULL,
  `date` date DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` enum('pending','paid') DEFAULT NULL,
  `invoice_number` varchar(100) DEFAULT NULL,
  `include_vat` tinyint(1) DEFAULT NULL,
  `vat_amount` decimal(12,4) DEFAULT NULL,
  `requires_invoice` tinyint(1) DEFAULT NULL,
  `invoice_attachment` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

--
-- Dumping data for table `subcontractor_payments`
--

INSERT INTO `subcontractor_payments` (`id`, `subcontractor_id`, `project_id`, `amount`, `date`, `description`, `status`, `invoice_number`, `include_vat`, `vat_amount`, `requires_invoice`, `invoice_attachment`) VALUES
('1761818411559', '1761818356531', 'PROJ-WCC-002/2025', 1409.06, '2025-10-26', 'Variation Payment', 'paid', 'nil', 0, 0.0000, NULL, NULL),
('1761818443482', '1761818356531', 'PROJ-WCC-002/2025', 2500.00, '2025-10-24', 'Idrees Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763983732135', '1761818356531', 'PROJ-WCC-002/2025', 500.00, '2025-03-11', 'Invoice', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763985787619', '1761818356531', 'PROJ-WCC-002/2025', 1900.00, '2025-03-24', 'Progressive Payment', 'paid', '00', 1, 247.8300, NULL, NULL),
('1763986158299', '1761818356531', 'PROJ-WCC-002/2025', 22600.00, '2025-03-26', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763986507976', '1761818356531', 'PROJ-WCC-010/2025', 1400.00, '2025-03-27', 'Demolishing Work', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763987241237', '1761818356531', 'PROJ-WCC-002/2025', 25000.00, '2025-02-24', 'Advance Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763987999501', '1761818356531', 'PROJ-WCC-002/2025', 7000.00, '2025-04-05', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763988055165', '1761818356531', 'PROJ-WCC-002/2025', 3500.00, '2025-04-11', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763995813562', '1761818356531', 'PROJ-WCC-010/2025', 3500.00, '2025-04-11', 'Work', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763996241774', '1761818356531', 'PROJ-WCC-002/2025', 5000.00, '2025-04-13', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763996889316', '1761818356531', 'PROJ-WCC-002/2025', 5000.00, '2025-04-22', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763997166075', '1761818356531', 'PROJ-WCC-002/2025', 7500.00, '2025-04-27', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763997201300', '1761818356531', 'PROJ-WCC-002/2025', 5000.00, '2025-04-26', 'Carpet Payment', 'paid', '00', 1, 652.1700, NULL, NULL),
('1763997230606', '1761818356531', 'PROJ-WCC-002/2025', 10000.00, '2025-04-26', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763997574526', '1761818356531', 'PROJ-WCC-002/2025', 400.00, '2025-04-26', 'Carpet', 'paid', '00', 1, 52.1700, NULL, NULL),
('1763997679152', '1761818356531', 'PROJ-WCC-002/2025', 3000.00, '2025-04-30', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763998326855', '1761818356531', 'PROJ-WCC-002/2025', 1000.00, '2025-05-01', 'Signage', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763998890410', '1761818356531', 'PROJ-WCC-002/2025', 2000.00, '2025-05-02', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1763999233700', '1761818356531', 'PROJ-WCC-002/2025', 4000.00, '2025-05-05', 'Progressive Payment', 'paid', '00', 0, 0.0000, NULL, NULL),
('1764056352985', '1761818356531', 'PROJ-WCC-002/2025', 2500.00, '2025-05-22', 'Progressive Payment', 'paid', '00', 1, 326.0900, NULL, NULL);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `subcontractor_payments`
--
ALTER TABLE `subcontractor_payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `subcontractor_id` (`subcontractor_id`),
  ADD KEY `project_id` (`project_id`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `subcontractor_payments`
--
ALTER TABLE `subcontractor_payments`
  ADD CONSTRAINT `subcontractor_payments_ibfk_1` FOREIGN KEY (`subcontractor_id`) REFERENCES `subcontractors` (`id`),
  ADD CONSTRAINT `subcontractor_payments_ibfk_2` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
