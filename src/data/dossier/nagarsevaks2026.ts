import { LocalizedText } from './types';

export interface NagarsevakRecord {
  srNo: number;
  seat: string;
  wardNumber: number;
  seatLetter: string;
  name: string;
  localizedName: LocalizedText;
}

const RAW_NAGARSEVAKS_2026: ReadonlyArray<
  readonly [number, string, string, string, string]
> = [
  [1, '1A', 'Jayant Shankar Baswant', 'जयंत शंकर बसवंत', 'जयंत शंकर बसवंत'],
  [2, '1B', 'Adv. Asmita Vishal Patil', 'अॅड. अस्मिता विशाल पाटील', 'एड. अस्मिता विशाल पाटिल'],
  [3, '1C', 'Sunanda Pramod Patil', 'सुनंदा प्रमोद पाटील', 'सुनंदा प्रमोद पाटिल'],
  [4, '1D', 'Sadanand Gajanan Patil', 'सदानंद गजानन पाटील', 'सदानंद गजानन पाटिल'],
  [5, '3A', 'Narendra Vasant Patil', 'नरेंद्र वसंत पाटील', 'नरेंद्र वसंत पाटिल'],
  [6, '3B', 'Zeenat Tanveer Zahidi', 'झिनत तन्वीर झाहिदी', 'ज़ीनत तनवीर ज़ाहिदी'],
  [7, '3C', 'Suvarna Rajendra Gaikwad', 'सुवर्णा राजेंद्र गायकवाड', 'सुवर्णा राजेंद्र गायकवाड़'],
  [8, '3D', 'Rohan Shankar Sawant', 'रोहन शंकर सावंत', 'रोहन शंकर सावंत'],
  [9, '4A', 'Amruta Atul Chorghe', 'अमृता अतुल चोरघे', 'अमृता अतुल चोरघे'],
  [10, '4B', 'Mamta Durgesh Suman', 'ममता दुर्गेश सुमन', 'ममता दुर्गेश सुमन'],
  [11, '4C', 'Prafull Jagannath Sane', 'प्रफुल्ल जगन्नाथ साने', 'प्रफुल्ल जगन्नाथ साने'],
  [12, '4D', 'Ajiv Yashwant Patil', 'अजीव यशवंत पाटील', 'अजीव यशवंत पाटिल'],
  [13, '6B', 'Sangita Kishor Bhere', 'संगीता किशोर भेरे', 'संगीता किशोर भेरे'],
  [14, '7A', 'Pratibha Kishor Patil', 'प्रतिभा किशोर पाटील', 'प्रतिभा किशोर पाटिल'],
  [15, '7B', 'Minu Dhananjay Jha', 'मीनू धनंजय झा', 'मीनू धनंजय झा'],
  [16, '7C', 'Prashant Dattatray Raut', 'प्रशांत दत्तात्रय राऊत', 'प्रशांत दत्तात्रेय राउत'],
  [17, '7D', 'Nishad Chorghe', 'निषाद चोरघे', 'निषाद चोरघे'],
  [18, '8A', 'Neeta Sunil Gharat', 'नीता सुनील घरत', 'नीता सुनील घरत'],
  [19, '8B', 'Pradipika Atul Singh', 'प्रदीपिका अतुल सिंग', 'प्रदीपिका अतुल सिंह'],
  [20, '8C', 'Pankaj Prabhakar Patil', 'पंकज प्रभाकर पाटील', 'पंकज प्रभाकर पाटिल'],
  [21, '8D', 'Sachin Sambhaji Desai', 'सचिन संभाजी देसाई', 'सचिन संभाजी देसाई'],
  [22, '9A', 'Rupali Sunil Patil', 'रूपाली सुनील पाटील', 'रूपाली सुनील पाटिल'],
  [23, '9B', 'Suman Kiran Kakade', 'सुमन किरण काकडे', 'सुमन किरण काकड़े'],
  [24, '9C', 'Nilesh Damodar Deshmukh', 'निलेश दामोदर देशमुख', 'निलेश दामोदर देशमुख'],
  [25, '9D', 'Vinod Harishchandra Jadhav', 'विनोद हरिश्चंद्र जाधव', 'विनोद हरिश्चंद्र जाधव'],
  [26, '12A', 'Jyoti Deepak Mhatre', 'ज्योती दीपक म्हात्रे', 'ज्योति दीपक म्हात्रे'],
  [27, '12B', 'Swapnil Jagannath Kavali', 'स्वप्नील जगन्नाथ कवळी', 'स्वप्निल जगन्नाथ कवली'],
  [28, '12C', 'Ranjana Ladkya Thalekar', 'रंजना लाडक्या थळेकर', 'रंजना लाडक्या थलेकर'],
  [29, '12D', 'Dominic Ignatius Rumav', 'डोमिनिक इग्नेशियस रुमाव', 'डोमिनिक इग्नेशियस रुमाव'],
  [30, '13A', 'Adv. Deepti Chetan Bhoir', 'अॅड. दीप्ती चेतन भोईर', 'एड. दीप्ति चेतन भोईर'],
  [31, '13C', 'Marshall Dominic Lopes', 'मार्शल डोमिनिक लोपिस', 'मार्शल डोमिनिक लोपिस'],
  [32, '13D', 'Paresh Prabhakar Kini', 'परेश प्रभाकर किणी', 'परेश प्रभाकर किनी'],
  [33, '14A', 'Sarita Prashant More', 'सरिता प्रशांत मोरे', 'सरिता प्रशांत मोरे'],
  [34, '14B', 'Atul Ramesh Salunkhe', 'अतुल रमेश साळुंखे', 'अतुल रमेश सालुंखे'],
  [35, '14C', 'Gayatri Agasti Sawant', 'गायत्री अगस्ती सावंत', 'गायत्री अगस्ती सावंत'],
  [36, '14D', 'Alamgir Dyer', 'आलमगीर डायर', 'आलमगीर डायर'],
  [37, '19A', 'Lata Randhir Kamble', 'लता रणधीर कांबळे', 'लता रणधीर कांबले'],
  [38, '19B', 'Santur Dharma Yadav', 'संतूर धर्मा यादव', 'संतूर धर्मा यादव'],
  [39, '19C', 'Prafull Govind Patil', 'प्रफुल्ल गोविंद पाटील', 'प्रफुल्ल गोविंद पाटिल'],
  [40, '19D', 'Arshad Jainullah Chaudhary', 'अर्शद जैनुल्लाह चौधरी', 'अरशद जैनुल्लाह चौधरी'],
  [41, '20A', 'Prasanna Sadanand Bhatankar', 'प्रसन्न सदानंद भटणकर', 'प्रसन्न सदानंद भटणकर'],
  [42, '20B', 'Ramesh Jayram Ghorakana', 'रमेश जयराम घोरकणा', 'रमेश जयराम घोरकणा'],
  [43, '20C', 'Yogita Dev Patil', 'योगिता देव पाटील', 'योगिता देव पाटिल'],
  [44, '20D', 'Nisha Jagdish Bhoir', 'निशा जगदीश भोईर', 'निशा जगदीश भोईर'],
  [45, '21B', 'Prarthana Pravin Monde', 'प्रार्थना प्रवीण मोंडे', 'प्रार्थना प्रवीण मोंडे'],
  [46, '21C', 'Kajal Nitin Gopale', 'काजल नितीन गोपाळे', 'काजल नितिन गोपाले'],
  [47, '21D', 'Ajit Anant Bhoir', 'अजित अनंत भोईर', 'अजीत अनंत भोईर'],
  [48, '24A', 'Kalpesh Narayan Mankar', 'कल्पेश नारायण मानकर', 'कल्पेश नारायण मानकर'],
  [49, '24B', 'Suvarna Ajit Patil', 'सुवर्णा अजित पाटील', 'सुवर्णा अजीत पाटिल'],
  [50, '24C', 'Pushpa Sandesh Jadhav', 'पुष्पा संदेश जाधव', 'पुष्पा संदेश जाधव'],
  [51, '24D', 'Anthony (Ajay) Rodrigues', 'अँथनी (अजय) रॉड्रिग्ज', 'एंथनी (अजय) रॉड्रिग्स'],
  [52, '25A', 'Rohini Nilesh Jadhav', 'रोहिणी निलेश जाधव', 'रोहिणी निलेश जाधव'],
  [53, '25B', 'Pankaj Narayan Chorghe', 'पंकज नारायण चोरघे', 'पंकज नारायण चोरघे'],
  [54, '25C', 'Aruna Vijay Dabare', 'अरुणा विजय डाबरे', 'अरुणा विजय डाबरे'],
  [55, '25D', 'Laurel Diego Dias', 'लॉरेल डिएगो डायस', 'लॉरेल डिएगो डायस'],
  [56, '26A', 'Pramila Manohar Patil', 'प्रमिला मनोहर पाटील', 'प्रमिला मनोहर पाटिल'],
  [57, '26B', 'Marshlin Chako', 'मार्शलिन चाको', 'मार्शलिन चाको'],
  [58, '26C', 'Prakash Duma Rodrigues', 'प्रकाश डुमा रॉड्रिग्ज', 'प्रकाश डुमा रॉड्रिग्स'],
  [59, '26D', 'Chandrashekhar Shantaram Dhuri', 'चंद्रशेखर शांताराम धुरी', 'चंद्रशेखर शांताराम धुरी'],
  [60, '27A', 'Jyotsna Sharad Bhagali', 'ज्योत्स्ना शरद भागळी', 'ज्योत्स्ना शरद भागली'],
  [61, '27B', 'Sunil Moreshwar Acholkar', 'सुनील मोरेश्वर आचोळकर', 'सुनील मोरेश्वर आचोलकर'],
  [62, '27C', 'Deepa Sujesh Patil', 'दीपा सुजेश पाटील', 'दीपा सुजेश पाटिल'],
  [63, '27D', 'Kanhaiya (Beta) Manohar Bhoir', 'कन्हैया (बेटा) मनोहर भोईर', 'कन्हैया (बेटा) मनोहर भोईर'],
  [64, '28A', 'Ashish Jay Vartak', 'आशिष जय वर्तक', 'आशीष जय वर्तक'],
  [65, '28B', 'Jyoti Machindra Dhondekar', 'ज्योती मच्छिंद्र धोंडेकर', 'ज्योति मच्छिंद्र धोंडेकर'],
  [66, '28C', 'Beena Michael Furtado', 'बीना मायकल फुर्टाडो', 'बीना माइकल फुर्टाडो'],
  [67, '28D', 'Pravin Chinnaya Shetty', 'प्रवीण चिन्नय्या शेट्टी', 'प्रवीण चिन्नय्या शेट्टी'],
  [68, '29A', 'Alka Satish Gamjya', 'अलका सतीश गमज्या', 'अलका सतीश गमज्या'],
  [69, '29B', 'Dr. Shubhangi Hemant Patil', 'डॉ. शुभांगी हेमंत पाटील', 'डॉ. शुभांगी हेमंत पाटिल'],
  [70, '29C', 'Afif Jamil Ahmed Sheikh', 'अफीफ जमील अहमद शेख', 'अफीफ जमील अहमद शेख']
];

export const BVA_NAGARSEVAKS_2026: readonly NagarsevakRecord[] = RAW_NAGARSEVAKS_2026.map(
  ([srNo, seat, en, mr, hi]) => {
    const match = /^(\d+)([A-Z])$/.exec(seat);
    return {
      srNo,
      seat,
      wardNumber: match ? Number(match[1]) : 0,
      seatLetter: match ? match[2] : '',
      name: en,
      localizedName: { en, mr, hi }
    };
  }
);
