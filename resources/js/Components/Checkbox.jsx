export default function Checkbox({ className = '', ...props }) {
    return (
        <input
            {...props}
            type="checkbox"
            className={
                'rounded border-gray-300 text-[#123B33] border border-[#DFE2DA] focus:ring-indigo-500 ' +
                className
            }
        />
    );
}
