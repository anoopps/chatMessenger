// chat controller
import { Request, response, Response } from "express";
import * as chatService from "./chatService";
import { getIO } from "../../sockets";
import { getChatRoomSocketName } from "../../sockets/chat.socket";
import console, { log } from "node:console";

export const createChatRoom = async (req: Request, res: Response) => {
    try {

        // chatService        
        const isGroup = Boolean(req.body.isGroup);
        const chatRoomName = req.body.name ?? null;
        const user = req.user?.userId;

        let memberIds: Array<number> = [];
        const memberId = req.body.memberId ?? null;

        if (!user) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        if (memberId) {
            memberIds = memberIds.concat(memberId);
        }

        const validatedMemberIds = memberIds.map(id => Number(id)).filter(id => !isNaN(id));

        let dataObj = {
            isGroup,
            chatRoomName,
            memberIds: validatedMemberIds,
            user
        };

        const result = await chatService.createChatRoom(dataObj);
        console.log(result);
        res.status(201).json({
            success: true,
            message: "Chatroom Successfully Created",
            data: result
        });
    } catch (e: any) {
        res.status(400).json({
            success: false,
            message: e.message
        });
    }
};

// get loggedIn user chatroom 
export const getMyChatRooms = async (req: Request, res: Response) => {

    try {

        const user = req.user?.userId;
        const data = await chatService.getChatrooms(user);

        return res.status(200).json({
            success: true,
            data
        });
    } catch (error: any) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

export const sendMessage = async (req: Request, res: Response) => {

    try {
        console.log(req.body);
        const chatRoomId = String(req.params.roomId);
        const userId = req.user?.userId;
        const userName = req.user?.name;
        const { message } = req.body;
        const io = getIO();

        const data = await chatService.validateAndSendMessage(userId, chatRoomId, message);
        const messageData = {
            ...data,
            user: {
                id: userId,
                name: userName
            }
        };

        const roomName = getChatRoomSocketName(chatRoomId);

        // Emit to room
        io.to(roomName).emit("receive_message", messageData);
        console.log(roomName);
        const sockets = await io.in(roomName).fetchSockets();
        console.log("Sockets in room:", sockets.length);

        res.status(201).json({
            success: true,
            message: "Message sent successfully",
            data: messageData
        });
    } catch (error: any) {

        if (error.isOperational) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
        }
    }
};

export const getMessages = async (req: Request, res: Response) => {

    try {
        // reads the chatroom id
        const chatroomId = Number(req.params.roomId);
        const userId = Number(req.user?.userId);

        if (!userId) {
            throw new Error("Unauthorized");
        }

        if (!chatroomId) {
            throw new Error("ChatroomId is required");
        }

        // validate the chatroom id 
        const isValidChatRoom = await chatService.isChatRoomParticipant(userId, chatroomId);

        // if not a valid chatroom participant
        if (!isValidChatRoom) {
            throw new Error("User is not part of this chatroom");
        }

        // queries the message from the database
        const response = await chatService.getChatroomMessages(chatroomId);

        // return response 
        return res.status(200).json({
            success: true,
            data: response
        });

    } catch (error: any) {
        return res.status(400).json({
            success: false,
            error: error.message
        });
    }
}
