-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 103.212.121.63:3306
-- Generation Time: Feb 26, 2026 at 08:00 PM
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
-- Table structure for table `ProjectPayments`
--

CREATE TABLE `ProjectPayments` (
  `Id` varchar(50) NOT NULL,
  `ProjectId` varchar(50) DEFAULT NULL,
  `Amount` decimal(18,2) DEFAULT NULL,
  `Date` date DEFAULT NULL,
  `Description` text DEFAULT NULL,
  `IncludeVAT` tinyint(1) DEFAULT NULL,
  `VATAmount` decimal(18,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

--
-- Dumping data for table `ProjectPayments`
--

INSERT INTO `ProjectPayments` (`Id`, `ProjectId`, `Amount`, `Date`, `Description`, `IncludeVAT`, `VATAmount`) VALUES
('1761677985909', 'PROJ-WCC-001/2025', 26110.75, '2025-10-15', 'Advance payment', 1, 3405.75),
('PAY-1765872721364', 'PROJ-WCC-001/2025', 26110.75, '2025-12-09', 'Balance Payment', 1, 3916.61),
('PAY-1765872881860', 'PROJ-WCC-001/2025', 9775.00, '2025-12-09', 'Variation Payment [VARIATION]', 1, 1466.25),
('PAY-1765872964826', 'PROJ-WCC-001/2025', 9775.00, '2025-12-09', 'Payment', 1, 1466.25);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `ProjectPayments`
--
ALTER TABLE `ProjectPayments`
  ADD PRIMARY KEY (`Id`),
  ADD KEY `ProjectId` (`ProjectId`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `ProjectPayments`
--
ALTER TABLE `ProjectPayments`
  ADD CONSTRAINT `ProjectPayments_ibfk_1` FOREIGN KEY (`ProjectId`) REFERENCES `Projects` (`Id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
