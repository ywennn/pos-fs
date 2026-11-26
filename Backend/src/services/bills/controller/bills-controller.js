import BillsRepository from "../repositories/bills-repositories.js";
import response from "../../../utils/response.js";
import { NotFoundError } from "../../../exceptions/index.js";
import { io } from "../../../server.js";

const createBill = async (req, res, next) => {
  try {
    const { customerName, orderType, notes } = req.body;
    const bill = await BillsRepository.createBill({
      customerName,
      orderType: orderType || "DINE_IN",
      notes,
    });

    if (io) {
      io.of("/kiosk").emit("bill:created", { bill });
    }

    return response(res, 201, "Bill berhasil dibuat", { bill });
  } catch (error) {
    return next(error);
  }
};

const getBillByCode = async (req, res, next) => {
  try {
    const { billCode } = req.params;
    const bill = await BillsRepository.getBillByCode(billCode);
    if (!bill) {
      return next(new NotFoundError(`Bill dengan kode '${billCode}' tidak ditemukan`));
    }

    return response(res, 200, "Berhasil mendapatkan data bill", { bill });
  } catch (error) {
    return next(error);
  }
};

const getBillById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const bill = await BillsRepository.getBillById(id);
    if (!bill) {
      return next(new NotFoundError("Bill tidak ditemukan"));
    }

    return response(res, 200, "Berhasil mendapatkan data bill", { bill });
  } catch (error) {
    return next(error);
  }
};

const getAllBills = async (req, res, next) => {
  try {
    const { status, orderType, limit, page } = req.query;
    const numLimit = Number(limit) || 50;
    const numPage = Number(page) || 1;
    const offset = (numPage - 1) * numLimit;

    const bills = await BillsRepository.getAllBills({
      status,
      orderType,
      limit: numLimit,
      offset,
    });

    return response(res, 200, "Berhasil mendapatkan daftar bill", {
      page: numPage,
      limit: numLimit,
      bills,
    });
  } catch (error) {
    return next(error);
  }
};

const mergeBills = async (req, res, next) => {
  try {
    const { targetBillId, sourceBillIds } = req.body;
    const updatedBill = await BillsRepository.mergeBills({
      targetBillId,
      sourceBillIds,
    });

    if (io) {
      io.of("/kiosk").emit("bill:merged", {
        targetBillId,
        sourceBillIds,
        updatedBill,
      });
    }

    return response(res, 200, "Bill berhasil digabungkan", {
      bill: updatedBill,
    });
  } catch (error) {
    return next(error);
  }
};

const closeBill = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, paidAmount } = req.body;
    const bill = await BillsRepository.closeBill(id, {
      status: status || "PAID",
      paidAmount,
    });

    if (io) {
      io.of("/kiosk").emit("bill:closed", { bill });
    }

    return response(res, 200, "Bill berhasil ditutup", { bill });
  } catch (error) {
    return next(error);
  }
};

export {
  createBill,
  getBillByCode,
  getBillById,
  getAllBills,
  mergeBills,
  closeBill,
};
